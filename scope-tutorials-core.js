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
 ["greatest-team-ever","Greatest Team Ever","GM Universe","Build a lineup of legends within a fictional budget and compare it with a modeled rival.","./playbook.html?view=Greatest%20Team%20Ever"],
 ["creator-rundown","Broadcast Rundown","Fan Creator Studio","Turn your next fan podcast or video into a timed show plan.","./fan-creator-studio.html?view=rundown"],
 ["creator-match-bingo","Fan Match Bingo","Fan Creator Studio","Make your own observation checklist for a game or movie night.","./fan-creator-studio.html?view=bingo"],
 ["creator-taste-map","Fan Taste Map","Fan Creator Studio","Explore whether you most enjoy strategy, analysis, storytelling, or competition.","./fan-creator-studio.html?view=persona"],
 ["creator-debate-rehearsal","Debate Rehearsal","Fan Creator Studio","Build a fair argument on a sports or cinema topic, without a judged score.","./fan-creator-studio.html?view=debate"],
 ["literacy-nba-clock","NBA Clock Operator","Sports Literacy Lab","Learn the game clock and shot clock through original illustrative situations.","./sports-literacy-lab.html?view=nba-clock"],
 ["literacy-nfl-clock","NFL Clock Manager","Sports Literacy Lab","Learn game-clock restarts, play-clock intervals, and the timeout inventory.","./sports-literacy-lab.html?view=nfl-clock"],
 ["literacy-nba-box","NBA Shooting Efficiency","Sports Literacy Lab","Explore how different shot types change the meaning of a fictional basketball box score.","./sports-literacy-lab.html?view=nba-box"],
 ["literacy-nfl-box","NFL Box Score Reader","Sports Literacy Lab","Learn what completion rate, passing efficiency and team context actually measure.","./sports-literacy-lab.html?view=nfl-box"],
 ["literacy-catch","NFL Catch Criteria","Sports Literacy Lab","Practice reading original football catch scenarios through the stated evidence.","./sports-literacy-lab.html?view=catch"],
 ["fan-night-scheduler","Watch Party Scheduler","Fan Night","Turn your own date, time zone and venue into a real calendar invitation draft.","./scope-fan-night.html#plan"],
 ["fan-night-replay","Spoiler-Free Replay Queue","Fan Night","Protect replay labels, reveal only when ready, and mark games watched.","./scope-fan-night.html#replay"],
 ["fan-night-ready","Viewing Readiness Checklist","Fan Night","Check your legal viewing access and setup before missing a minute.","./scope-fan-night.html#ready"],
 ["fan-night-crew","Crew RSVP & Snack Planner","Fan Night","Turn anonymous RSVP counts into portions, drinks and a copy-ready draft.","./scope-fan-night.html#crew"],
 ["fan-night-draw","No-Repeat Movie Night Draw","Fan Night","Let your own shortlist choose the next movie without repeating a title.","./scope-fan-night.html#draw"],
 ["fan-night-timer","Break Timer","Fan Night","Run an elapsed-time intermission countdown, pause it, and resume.","./scope-fan-night.html#timer"],
 ["journal-sports-outings","Sports Outing Diary","Fan Memory Journal","Save the games you experienced as private, editable fan memories.","./scope-fan-journal.html#sports"],
 ["journal-film-viewings","Film Viewing Diary","Fan Memory Journal","Log individual film viewings and rewatches with separate personal ratings.","./scope-fan-journal.html#films"],
 ["journal-moments","Favorite Moments Timeline","Fan Memory Journal","Combine and filter favorite sports and film memories, then export your selection.","./scope-fan-journal.html#moments"],
 ["journal-year-recap","Personal Year Recap","Fan Memory Journal","See authentic totals calculated from your own saved journal entries.","./scope-fan-journal.html#year"],
 ["journal-memorabilia","Physical Memorabilia Organizer","Fan Memory Journal","Organize real keepsakes and export a private, filtered inventory.","./scope-fan-journal.html#collection"],
 ["coach-play-board","Play Design Board","Coach Lab","Open Coach Lab to build your original basketball or football diagram.","./scope-coach-lab.html?view=board"],
 ["coach-shot-map","Basketball Shot Map","Coach Lab","Track a fictional example or your own basketball practice, one shot at a time.","./scope-coach-lab.html?view=shots"],
 ["coach-drive-tracker","Football Drive Tracker","Coach Lab","Learn how a drive develops with a simplified, illustrative play tracker.","./scope-coach-lab.html?view=drive"],
 ["coach-film-notebook","Film Study Notebook","Coach Lab","Create a private, timestamped notebook while watching your own game or a legal clip.","./scope-coach-lab.html?view=film"],
 ["scope-weekly-spotlight","What’s New & Weekly Spotlight","Explore & Spotlight","Find dated Full Scope releases, featured stories, and ways to join fan challenges.","./scope-weekly-spotlight.html"],
 ["feedback-bug-reports","Feedback & Bug Reports","Explore & Spotlight","The private feedback center helps you prepare a reproducible issue or feature suggestion. This is a local demonstration.","./playbook.html?view=Feedback%20%26%20Bug%20Reports"],
 ["gm-report-card","GM Report Card","Explore & Spotlight","The report card displays results of your own local Playbook franchise model.","./playbook.html?view=GM%20Report%20Card"],
 ["film-craft-frame","Frame Composition Playground","Film Craft Lab","Reframe one original scene for different screens, and see how the crop changes.","./film-craft-lab.html?tool=frame"],
 ["film-craft-light","Lighting & Mood Lab","Film Craft Lab","Change the lighting of one original geometric subject and observe the effect.","./film-craft-lab.html?tool=light"],
 ["film-craft-continuity","Continuity Detective","Film Craft Lab","Can you identify visual continuity changes between two illustrated takes?","./film-craft-lab.html?tool=continuity"],
 ["film-craft-edit","Edit Sequencing Workshop","Film Craft Lab","Build clarity or tension by arranging original shot cards into an intentional sequence.","./film-craft-lab.html?tool=edit"],
 ["film-craft-production","Production Planning Lab","Film Craft Lab","Design a fictional shoot plan and balance creative goals within a limited time window.","./film-craft-lab.html?tool=production"],
 ["movie-bracket-battles","Movie Bracket Battles","Cinema","Run an eight-film local favorite bracket and crown your own champion.","./playbook.html?view=Movie%20Bracket%20Battles"],
 ["movie-rankings","Movie Rankings","Cinema","Search real films, manage your local watchlist, and understand personal rating controls.","./playbook.html?view=Movie%20Rankings"],
 ["oscar-predictor","Oscar Predictor","Cinema","Save your own preliminary awards opinions privately, separate from actual published ballots.","./playbook.html?view=Oscar%20Predictor"],
 ["script-flip","Script Flip","Cinema","Choose original scene clues, reveal hints, answer and review local practice results.","./football.html?movies=1&quotes=Movies#home"],
 ["universe-film-room","End Credit Takes Film Room","Cinema","Create an original fictional film, allocate 100 modeled credits, and review its simulated result.","./scope-universe.html?view=cinema"],
 ["interactive-magazine","Interactive Magazine","Editorial","Find original issues, linked activity cards, and copy a playable deep link.","./playbook.html?view=Interactive%20Magazine"],
 ["ask-nick","Ask Nick","Editorial","Draft a private editorial question and review optional publication consent; mock only.","./playbook.html?view=Ask%20Nick"],
 ["receipt-check","Receipt Check","Editorial","Understand resolved prediction records and their source links with an explicitly synthetic example.","./playbook.html?view=Receipt%20Check"],
 ["identity-badge","Original Team Badge Designer","Fan Identity Lab","Make a fictional club instantly recognizable.","./scope-identity.html?tool=badge"],
 ["identity-jersey","Fictional Jersey Kit Designer","Fan Identity Lab","Suit up your own fictional franchise.","./scope-identity.html?tool=jersey"],
 ["identity-sign","Game-Day Fan Sign Designer","Fan Identity Lab","Turn your fan energy into an original vector poster.","./scope-identity.html?tool=sign"],
 ["identity-bracket","Friendly Tournament Bracket Builder","Fan Identity Lab","Build your own friendly game-night tournament without stakes.","./scope-identity.html?tool=bracket"],
 ["hq-teams","Team Center","Full Scope HQ","Find and follow your favorite franchise.","./sports-center.html?view=teams&league=NBA"],
 ["hq-players","Player Center","Full Scope HQ","Find player profiles and follow a favorite.","./sports-center.html?view=players&league=NBA"],
 ["hq-history","Franchise History","Full Scope HQ","Explore past titles and franchise records.","./sports-center.html?view=history&league=NBA"],
 ["hq-comparison-lab","Comparison Lab","Full Scope HQ","Compare team stats side by side. Try it on The Full Scope today.","./sports-center.html?view=compare&league=NBA"],
 ["hq-game-day","Game Day","Full Scope HQ","Find schedules, recent results and game-day links.","./sports-center.html?view=gameday&league=NBA"],
 ["hq-prospects","Prospect Tracker","Full Scope HQ","Track the next generation with a personal watchlist.","./sports-center.html?view=prospects&league=NBA"],
 ["hq-rankings","Custom Power Rankings","Full Scope HQ","Create your own power rankings. Try it on The Full Scope today.","./sports-center.html?view=rankings&league=NBA"],
 ["hq-news-moves","News & Moves","Full Scope HQ","Separate reported stories from transaction snapshots.","./sports-center.html?view=news&league=NBA"],
 ["start-bench-cut","Start, Bench, Cut","Competition","Make one distinct choice per player in a friendly lineup debate.","./playbook.html?view=Start%2C%20Bench%2C%20Cut"],
 ["blind-player-rankings","Blind Player Rankings","Competition","Rank each hidden legend before the next reveal.","./playbook.html?view=Blind%20Player%20Rankings"],
 ["15-dream-team","$15 Dream Team (Fictional Credits)","Competition","Balance 15 fictional game credits with no actual money or stakes.","./playbook.html?view=%2415%20Dream%20Team"],
 ["sports-connections","Sports Connections","Competition","Find four factual sports groups using four mistakes or fewer.","./playbook.html?view=Sports%20Connections"],
 ["cinema-connections","Cinema Connections","Cinema","Match directors, cast and animation connections across four groups.","./playbook.html?view=Cinema%20Connections"],
 ["guess-the-movie","Guess the Movie","Cinema","Solve five original scene clues without copied footage or dialogue.","./playbook.html?view=Guess%20the%20Movie"],
 ["nba-sports-trivia","NBA Sports Trivia","Competition","Test basketball rules, roster and draft knowledge in a five-question round.","./?sport=basketball&play=trivia"],
 ["nfl-sports-trivia","NFL Sports Trivia","Competition","Test football knowledge and get instant feedback on your choices.","./football.html?play=trivia#draft"],
 ["movie-trivia","Movie Trivia","Cinema","Explore cast, acting nominees, directors and Oscar facts.","./football.html?hub=cinema#home"],
 ["career-portfolio","Creator Portfolio","Media Career Kit","Build a private portfolio that shows your own work and the skills behind it.","./media-career-kit.html?tool=portfolio"],
 ["career-interview","Mock Media Interview","Media Career Kit","Practice an original interview prompt and reflect on your own response.","./media-career-kit.html?tool=interview"],
 ["career-pitch","Editorial Pitch Draft","Media Career Kit","Give your editorial idea a clear audience, angle, and research plan before you pitch it.","./media-career-kit.html?tool=pitch"],
 ["career-calendar","Creator Release Calendar","Media Career Kit","Use a private release calendar to prioritize upcoming work and track progress.","./media-career-kit.html?tool=calendar"],
 ["career-media-kit","Creator Media Kit","Media Career Kit","Create a concise introduction using your real experience and truthful manual information.","./media-career-kit.html?tool=media-kit"],
 ["analytics-lineups","NBA Lineup Stint Recorder","Sports Analytics Workshop","Use the Analytics Workshop to record your own five-player basketball stints. These are fictional sample entries.","./sports-analytics-workshop.html?view=lineups"],
 ["analytics-drives","NFL Drive Efficiency Ledger","Sports Analytics Workshop","Study football offensive efficiency using your own completed drive summaries. The example entries are fictional.","./sports-analytics-workshop.html?view=drives"],
 ["analytics-pace","NBA Possession Pace Calculator","Sports Analytics Workshop","Explore how different possession counts affect scoring, using the same game-time interval.","./sports-analytics-workshop.html?view=pace"],
 ["analytics-scoring","Scoring Sensitivity Workshop","Sports Analytics Workshop","Experiment with two fictional basketball stat lines under your own scoring rules.","./sports-analytics-workshop.html?view=scoring"],
 ["analytics-chart","Multi-Series Chart Builder","Sports Analytics Workshop","Visualize your own sports observations. The example uses fictional practice points.","./sports-analytics-workshop.html?view=chart"],
 ["trip-outing-comparison","Game Outing Cost Comparison","Game-Day Trip Kit","Compare your own ticket and outing estimates with exact group and per-person totals.","./scope-game-day-trip.html#outing"],
 ["trip-expense-sharing","Group Expense Shares & Settlement","Game-Day Trip Kit","Divide paid group expenses using configurable weights, exact cents and a private worksheet.","./scope-game-day-trip.html#split"],
 ["trip-season-budget","Season Outing Budget & Commitments","Game-Day Trip Kit","Track your own paid and planned outing commitments against a personal budget.","./scope-game-day-trip.html#season"],
 ["trip-access-checklist","Venue Access & Arrival Checklist","Game-Day Trip Kit","Build personal access questions, mark reviewed topics, and download a private checklist.","./scope-game-day-trip.html#access"],
 ["trip-transport-worksheet","Multi-Leg Transport & Pack Worksheet","Game-Day Trip Kit","Plan user-entered transport legs, check timing overlaps and organize a pack list.","./scope-game-day-trip.html#route"],
 ["party-quiz","Create a Custom Quiz Deck","Party Challenge Maker","Write the questions. Challenge your friends.","./scope-party.html?tool=quiz"],
 ["party-pairs","Matching Pairs Maker","Party Challenge Maker","Turn your own words into a memory game.","./scope-party.html?tool=pairs"],
 ["party-tiers","Custom Tier Board","Party Challenge Maker","Rank anything with your own rules. Try it on The Full Scope today.","./scope-party.html?tool=tiers"],
 ["party-score","Friendly Scorekeeper","Party Challenge Maker","Make game night totals easy to track.","./scope-party.html?tool=score"],
 ["party-words","Forbidden Words Card Maker","Party Challenge Maker","Can your friends guess without the forbidden words?","./scope-party.html?tool=words"],
 ["research-evidence-ledger","Claim & Evidence Ledger","Fan Research Desk","Tie a specific claim to actual manually observed source evidence.","./fan-research-desk.html?view=ledger"],
 ["research-source-compare","Source Comparison","Fan Research Desk","Compare two different accounts using the same neutral research rubric.","./fan-research-desk.html?view=compare"],
 ["research-chronology","Reporting Chronology","Fan Research Desk","Arrange source-linked event notes into an accurate personal timeline.","./fan-research-desk.html?view=chronology"],
 ["research-citations","Reading List & Citation Builder","Fan Research Desk","Build a consistent typed reading list and mark missing details honestly.","./fan-research-desk.html?view=citations"],
 ["research-interview","Interview Preparation","Fan Research Desk","Prepare neutral questions using public background and your own notes.","./fan-research-desk.html?view=interview"],
 ["discovery-market-map","Market Pinpoint","Discovery Lab","Locate franchise markets in a five-question real map challenge.","./scope-discovery.html?view=market-map"],
 ["discovery-roster-path","Roster Link Lab","Discovery Lab","Trace documented club and position paths in published roster snapshots.","./scope-discovery.html?view=roster-path"],
 ["discovery-film-path","Film Credit Paths","Discovery Lab","Find shortest connections between actors via documented shared credits.","./scope-discovery.html?view=film-path"],
 ["discovery-distance","Sports Distance Explorer","Discovery Lab","Build an approximate market circuit using great-circle distances, not itineraries.","./scope-discovery.html?view=distance"]
].map(([id,title,category,teaser,href])=>Object.freeze({id,title,category,teaser,href,video:'./tutorials/'+id+'.mp4',captions:'./tutorials/'+id+'.vtt',poster:'./tutorials/'+id+'.jpg'}));
const byId=id=>rows.find(x=>x.id===id)||null;
const featureVideo={"coach-play-board":"coach-play-board","coach-shot-map":"coach-shot-map","coach-drive-tracker":"coach-drive-tracker","coach-film-notebook":"coach-film-notebook","scope-weekly-spotlight":"scope-weekly-spotlight","feedback-bug-reports":"feedback-bug-reports","gm-report-card":"gm-report-card","film-craft-frame":"film-craft-frame","film-craft-light":"film-craft-light","film-craft-continuity":"film-craft-continuity","film-craft-edit":"film-craft-edit","film-craft-production":"film-craft-production","movie-bracket-battles":"movie-bracket-battles","movie-rankings":"movie-rankings","oscar-predictor":"oscar-predictor","script-flip":"script-flip","universe-film-room":"universe-film-room","interactive-magazine":"interactive-magazine","ask-nick":"ask-nick","receipt-check":"receipt-check","identity-badge":"identity-badge","identity-jersey":"identity-jersey","identity-sign":"identity-sign","identity-bracket":"identity-bracket","hq-teams":"hq-teams","hq-players":"hq-players","hq-history":"hq-history","hq-comparison-lab":"hq-comparison-lab","hq-game-day":"hq-game-day","hq-prospects":"hq-prospects","hq-rankings":"hq-rankings","hq-news-moves":"hq-news-moves","start-bench-cut":"start-bench-cut","blind-player-rankings":"blind-player-rankings","15-dream-team":"15-dream-team","sports-connections":"sports-connections","cinema-connections":"cinema-connections","guess-the-movie":"guess-the-movie","nba-sports-trivia":"nba-sports-trivia","nfl-sports-trivia":"nfl-sports-trivia","movie-trivia":"movie-trivia","career-portfolio":"career-portfolio","career-interview":"career-interview","career-pitch":"career-pitch","career-calendar":"career-calendar","career-media-kit":"career-media-kit","analytics-lineups":"analytics-lineups","analytics-drives":"analytics-drives","analytics-pace":"analytics-pace","analytics-scoring":"analytics-scoring","analytics-chart":"analytics-chart","trip-outing-comparison":"trip-outing-comparison","trip-expense-sharing":"trip-expense-sharing","trip-season-budget":"trip-season-budget","trip-access-checklist":"trip-access-checklist","trip-transport-worksheet":"trip-transport-worksheet","party-quiz":"party-quiz","party-pairs":"party-pairs","party-tiers":"party-tiers","party-score":"party-score","party-words":"party-words","research-evidence-ledger":"research-evidence-ledger","research-source-compare":"research-source-compare","research-chronology":"research-chronology","research-citations":"research-citations","research-interview":"research-interview","discovery-market-map":"discovery-market-map","discovery-roster-path":"discovery-roster-path","discovery-film-path":"discovery-film-path","discovery-distance":"discovery-distance","creator-rundown":"creator-rundown","creator-match-bingo":"creator-match-bingo","creator-taste-map":"creator-taste-map","creator-debate-rehearsal":"creator-debate-rehearsal","literacy-nba-clock":"literacy-nba-clock","literacy-nfl-clock":"literacy-nfl-clock","literacy-nba-box":"literacy-nba-box","literacy-nfl-box":"literacy-nfl-box","literacy-catch":"literacy-catch","fan-night-scheduler":"fan-night-scheduler","fan-night-replay":"fan-night-replay","fan-night-ready":"fan-night-ready","fan-night-crew":"fan-night-crew","fan-night-draw":"fan-night-draw","fan-night-timer":"fan-night-timer","journal-sports-outings":"journal-sports-outings","journal-film-viewings":"journal-film-viewings","journal-moments":"journal-moments","journal-year-recap":"journal-year-recap","journal-memorabilia":"journal-memorabilia","nba-lottery-simulator":"nba-lottery","nba-prospect-big-board-profiles":"nba-big-board","historical-redraft":"historical-redraft","expansion-draft":"expansion-draft","greatest-team-ever":"greatest-team-ever","arcade-roster-relay":"arcade-roster-relay","arcade-memory":"arcade-memory","arcade-draft-order":"arcade-draft-order","arcade-stat-sprint":"arcade-stat-sprint","arcade-film-lockbox":"arcade-film-lockbox","nba-mock-draft-simulator":"nba-draft","nba-trade-machine":"nba-trade","nfl-draft-simulator":"nfl-draft","nfl-trade-machine":"nfl-trade","our-gm-fantasy-hub":"fantasy","daily-challenge":"daily-challenges","build-your-dream-cast":"dream-cast","hq-my-full-scope":"my-scope","story-pitch":"story-pitch","story-trailer":"story-trailer","story-character":"story-character","story-scene":"story-scene","story-review":"story-review","daily-take":"daily-take","weekly-fantasy-beat-nick":"beat-nick","private-1-v-1-draft-duel":"private-draft-duel","scope-achievement-passport":"fan-passport"};
const forFeature=id=>byId(featureVideo[id]||'');
function route(path,search='',hash=''){
 const file=String(path).split('/').pop()||'index.html',q=new URLSearchParams(search),h=String(hash).toLowerCase();
 if(file==="scope-coach-lab.html")return ({"board":"coach-play-board","shots":"coach-shot-map","drive":"coach-drive-tracker","film":"coach-film-notebook"})[q.get("view")||"board"]||'';
 if(file==="playbook.html"&&({"Feedback & Bug Reports":"feedback-bug-reports","GM Report Card":"gm-report-card","Movie Bracket Battles":"movie-bracket-battles","Movie Rankings":"movie-rankings","Oscar Predictor":"oscar-predictor","Interactive Magazine":"interactive-magazine","Ask Nick":"ask-nick","Receipt Check":"receipt-check","Start, Bench, Cut":"start-bench-cut","Blind Player Rankings":"blind-player-rankings","$15 Dream Team":"15-dream-team","Sports Connections":"sports-connections","Cinema Connections":"cinema-connections","Guess the Movie":"guess-the-movie"})[q.get("view")])return ({"Feedback & Bug Reports":"feedback-bug-reports","GM Report Card":"gm-report-card","Movie Bracket Battles":"movie-bracket-battles","Movie Rankings":"movie-rankings","Oscar Predictor":"oscar-predictor","Interactive Magazine":"interactive-magazine","Ask Nick":"ask-nick","Receipt Check":"receipt-check","Start, Bench, Cut":"start-bench-cut","Blind Player Rankings":"blind-player-rankings","$15 Dream Team":"15-dream-team","Sports Connections":"sports-connections","Cinema Connections":"cinema-connections","Guess the Movie":"guess-the-movie"})[q.get("view")];
 if(file==="film-craft-lab.html")return ({"frame":"film-craft-frame","light":"film-craft-light","continuity":"film-craft-continuity","edit":"film-craft-edit","production":"film-craft-production"})[q.get("tool")||"frame"]||'';
 if(file==="scope-universe.html"&&({"cinema":"universe-film-room"})[q.get("view")])return ({"cinema":"universe-film-room"})[q.get("view")];
 if(file==="scope-identity.html")return ({"badge":"identity-badge","jersey":"identity-jersey","sign":"identity-sign","bracket":"identity-bracket"})[q.get("tool")||"badge"]||'';
 if(file==="sports-center.html"&&({"teams":"hq-teams","players":"hq-players","history":"hq-history","compare":"hq-comparison-lab","gameday":"hq-game-day","prospects":"hq-prospects","rankings":"hq-rankings","news":"hq-news-moves"})[q.get("view")])return ({"teams":"hq-teams","players":"hq-players","history":"hq-history","compare":"hq-comparison-lab","gameday":"hq-game-day","prospects":"hq-prospects","rankings":"hq-rankings","news":"hq-news-moves"})[q.get("view")];
 if(file==="media-career-kit.html")return ({"portfolio":"career-portfolio","interview":"career-interview","pitch":"career-pitch","calendar":"career-calendar","media-kit":"career-media-kit"})[q.get("tool")||"portfolio"]||'';
 if(file==="sports-analytics-workshop.html")return ({"lineups":"analytics-lineups","drives":"analytics-drives","pace":"analytics-pace","scoring":"analytics-scoring","chart":"analytics-chart"})[q.get("view")||"lineups"]||'';
 if(file==="scope-game-day-trip.html")return ({"#outing":"trip-outing-comparison","#split":"trip-expense-sharing","#season":"trip-season-budget","#access":"trip-access-checklist","#route":"trip-transport-worksheet"})[h||"#outing"]||'';
 if(file==="scope-party.html")return ({"quiz":"party-quiz","pairs":"party-pairs","tiers":"party-tiers","score":"party-score","words":"party-words"})[q.get("tool")||"quiz"]||'';
 if(file==="fan-research-desk.html")return ({"ledger":"research-evidence-ledger","compare":"research-source-compare","chronology":"research-chronology","citations":"research-citations","interview":"research-interview"})[q.get("view")||"ledger"]||'';
 if(file==="scope-discovery.html")return ({"market-map":"discovery-market-map","roster-path":"discovery-roster-path","film-path":"discovery-film-path","distance":"discovery-distance"})[q.get("view")||"market-map"]||'';
 if(file==='scope-weekly-spotlight.html')return 'scope-weekly-spotlight';
 if(file==='index.html'&&q.get('play')==='trivia')return 'nba-sports-trivia';
 if(file==='football.html'&&q.get('play')==='trivia')return 'nfl-sports-trivia';
 if(file==='football.html'&&q.get('movies')==='1'&&q.get('quotes')==='Movies')return 'script-flip';
 if(file==='football.html'&&q.get('hub')==='cinema')return 'movie-trivia';
 if(file==='fan-creator-studio.html')return ({"rundown":"creator-rundown","bingo":"creator-match-bingo","persona":"creator-taste-map","debate":"creator-debate-rehearsal"})[q.get('view')||'rundown']||'';
 if(file==='sports-literacy-lab.html')return ({"nba-clock":"literacy-nba-clock","nfl-clock":"literacy-nfl-clock","nba-box":"literacy-nba-box","nfl-box":"literacy-nfl-box","catch":"literacy-catch"})[q.get('view')||'nba-clock']||'';
 if(file==='scope-fan-night.html')return ({"#plan":"fan-night-scheduler","#replay":"fan-night-replay","#ready":"fan-night-ready","#crew":"fan-night-crew","#draw":"fan-night-draw","#timer":"fan-night-timer"})[h||'#plan']||'';
 if(file==='scope-fan-journal.html')return ({"#sports":"journal-sports-outings","#films":"journal-film-viewings","#moments":"journal-moments","#year":"journal-year-recap","#collection":"journal-memorabilia"})[h||'#sports']||'';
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
