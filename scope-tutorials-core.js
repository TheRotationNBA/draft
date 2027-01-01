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
 ['my-scope','My Full Scope','Personalization','Make it yours in seconds: your teams, favorite players, interests and personalized sports dashboard.','./sports-center.html?view=my'],
 ["story-pitch","Original Movie Pitch","Story Workshop","An original logline connects a hero, goal, obstacle and stakes.","./story-workshop.html?tool=pitch"],
 ["story-trailer","Timed Trailer Storyboard","Story Workshop","Plan the trailer before you shoot a single frame.","./story-workshop.html?tool=trailer"],
 ["story-character","Character Arc Workshop","Story Workshop","A strong character arc moves from belief, through pressure, to change.","./story-workshop.html?tool=character"],
 ["story-scene","Scene & Episode Planner","Story Workshop","Give every scene a purpose, a conflict, and a transition.","./story-workshop.html?tool=scene"],
 ["story-review","Spoiler-Safe Review Composer","Story Workshop","Use a private rubric to organize an original, spoiler safe film review.","./story-workshop.html?tool=review"],
 ["daily-take","The Daily Take","Competition","Pick a side in an original daily sports or film debate and come back tomorrow.","./scope-fan-polls.html?category=nba"],
 ["beat-nick","Weekly Beat Nick","Fantasy","Build five players and see how your lineup compares against Nick each week.","./index.html?sport=basketball&fantasy=1&beat=1"],
 ["private-draft-duel","Private Draft Duel","Competition","Build your roster over five draft rounds and challenge a friend for fun.","./draft-duel.html?league=NBA"],
 ["fan-passport","Full Scope Passport","Personalization","Make every game count toward your local personal accomplishments and collection.","./scope-passport.html"],
 ["arcade-roster-relay","Roster Relay","Scope Arcade","Match every player with their published franchise and listed position.","./scope-arcade.html?game=roster-relay"],
 ["arcade-memory","Court & Field Memory","Scope Arcade","Flip player and club cards, remember mismatches, and find all four pairs.","./scope-arcade.html?game=memory"],
 ["arcade-draft-order","Draft Time Machine","Scope Arcade","Rebuild the actual order of five historical selections.","./scope-arcade.html?game=draft-order"],
 ["arcade-stat-sprint","Stat Sprint","Scope Arcade","Pick the higher recorded statistic in five quick matchups.","./scope-arcade.html?game=stat-sprint"],
 ["arcade-film-lockbox","Film Lockbox","Scope Arcade","Assign four titles to overlapping release and credit clues.","./scope-arcade.html?game=film-lockbox"],
 ["nba-lottery","NBA Lottery Simulator","Basketball","Draw a hypothetical future order and carry it into your simulated draft.","./?sport=basketball#lotto"],
 ["nba-big-board","NBA Prospect Big Board","Basketball","Scout future players across five boards and examine their consensus profiles.","./?sport=basketball#bigBoard"],
 ["historical-redraft","Historical Redraft","GM Universe","Rewrite a historic draft with hindsight and test your own franchise decisions.","./playbook.html?view=Historical%20Redraft"],
 ["expansion-draft","Expansion Draft","GM Universe","Build a fictional franchise from available players under protected-list house rules.","./playbook.html?view=Expansion%20Draft"],
 ["greatest-team-ever","Greatest Team Ever","GM Universe","Build a lineup of legends within a fictional budget and compare it with a modeled rival.","./playbook.html?view=Greatest%20Team%20Ever"]
].map(([id,title,category,teaser,href])=>Object.freeze({id,title,category,teaser,href,video:'./tutorials/'+id+'.mp4',captions:'./tutorials/'+id+'.vtt',poster:'./tutorials/'+id+'.jpg'}));
const byId=id=>rows.find(x=>x.id===id)||null;
const featureVideo={"nba-lottery-simulator":"nba-lottery","nba-prospect-big-board-profiles":"nba-big-board","historical-redraft":"historical-redraft","expansion-draft":"expansion-draft","greatest-team-ever":"greatest-team-ever","arcade-roster-relay":"arcade-roster-relay","arcade-memory":"arcade-memory","arcade-draft-order":"arcade-draft-order","arcade-stat-sprint":"arcade-stat-sprint","arcade-film-lockbox":"arcade-film-lockbox","nba-mock-draft-simulator":"nba-draft","nba-trade-machine":"nba-trade","nfl-draft-simulator":"nfl-draft","nfl-trade-machine":"nfl-trade","our-gm-fantasy-hub":"fantasy","daily-challenge":"daily-challenges","build-your-dream-cast":"dream-cast","hq-my-full-scope":"my-scope","story-pitch":"story-pitch","story-trailer":"story-trailer","story-character":"story-character","story-scene":"story-scene","story-review":"story-review","daily-take":"daily-take","weekly-fantasy-beat-nick":"beat-nick","private-1-v-1-draft-duel":"private-draft-duel","scope-achievement-passport":"fan-passport"};
const forFeature=id=>byId(featureVideo[id]||'');
function route(path,search='',hash=''){
 const file=String(path).split('/').pop()||'index.html',q=new URLSearchParams(search),h=String(hash).toLowerCase();
 if(file==='scope-arcade.html')return ({"roster-relay":"arcade-roster-relay","memory":"arcade-memory","draft-order":"arcade-draft-order","stat-sprint":"arcade-stat-sprint","film-lockbox":"arcade-film-lockbox"})[q.get('game')||'roster-relay']||'';
 if(file==='story-workshop.html')return ({pitch:'story-pitch',trailer:'story-trailer',character:'story-character',scene:'story-scene',review:'story-review'})[q.get('tool')||'pitch']||'';
 if(file==='scope-fan-polls.html')return 'daily-take';if(file==='draft-duel.html')return 'private-draft-duel';if(file==='scope-passport.html')return 'fan-passport';
 if((file==='index.html'||file==='football.html')&&q.get('beat')==='1'&&q.get('fantasy')==='1')return 'beat-nick';
 if(file==='index.html'){if(h==='#lotto')return 'nba-lottery';if(h==='#bigboard')return 'nba-big-board';if(q.get('fantasy')==='1')return 'fantasy';return /desk|trade/i.test(h)?'nba-trade':'nba-draft'}
 if(file==='football.html'){if(q.get('hub')==='our-gm'||q.get('fantasy')==='1'||/fantasy|our-gm/i.test(h))return 'fantasy';if(q.get('competition')==='Daily Challenge')return 'daily-challenges';if(h==='#trade')return 'nfl-trade';if(h==='#draft')return 'nfl-draft';return ''}
 if(file==='daily-challenges.html')return 'daily-challenges';
 if(file==='playbook.html')return ({'Build Your Dream Cast':'dream-cast','Historical Redraft':'historical-redraft','Expansion Draft':'expansion-draft','Greatest Team Ever':'greatest-team-ever'})[q.get('view')]||'';
 if(file==='scope-account.html'||(file==='sports-center.html'&&q.get('view')==='my'))return 'my-scope';
 return '';
}
function catalog(raw){
 if(!raw||raw.version!==1||!Array.isArray(raw.items))return [];
 const got=new Map();
 for(const x of raw.items){const row=byId(x?.id);if(!row||got.has(row.id)||!Number.isFinite(x.seconds)||x.seconds<25||x.seconds>70||!Array.isArray(x.steps)||x.steps.length<2||x.steps.length>6||x.steps.some(t=>typeof t!=='string'||!t.trim()||t.length>240))continue;got.set(row.id,{...row,seconds:Math.round(x.seconds),steps:x.steps.map(t=>t.trim())})}
 return rows.map(r=>got.get(r.id)).filter(Boolean);
}
return Object.freeze({rows:Object.freeze(rows),byId,forFeature,route,catalog});
});
