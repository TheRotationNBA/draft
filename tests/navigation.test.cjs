const {test}=require('node:test'),assert=require('node:assert/strict'),C=require('../scope-navigation-core.js');
test('Public routes allow known destinations and reject private, malformed, unsafe routes',()=>{
 assert.equal(C.route('daily-challenges.html'),'./daily-challenges.html');
 assert.equal(C.route('football.html?quotes=NBA&daily=1'),'./football.html?quotes=NBA&daily=1');
 assert.equal(C.route('football.html?quotes=NBA&daily=private'),null);
 assert.equal(C.route('?sport=basketball#saved'),'./index.html?sport=basketball#saved');
 assert.equal(C.route('./scope-universe.html?view=sync'),'./scope-universe.html?view=sync');
 assert.equal(C.route('https://movies.disney.com/gatto'),'https://movies.disney.com/gatto');
 assert.equal(C.route('https://www.paramount.com/movies/sonic-the-hedgehog-4'),'https://www.paramount.com/movies/sonic-the-hedgehog-4');
 assert.equal(C.route('https://www.focusfeatures.com/play-house'),'https://www.focusfeatures.com/play-house');
 assert.equal(C.route('https://www.lionsgate.com/'),'https://www.lionsgate.com/');
 assert.equal(C.route('https://www.lionsgate.com/?secret=abc'),null);
 for(const href of ['','javascript:alert(1)','//evil.example/','admin.html','football.html?token=secret','sports-studio.html?game=secret','https://thefullscope.substack.com/p/a?private=secret','https://unrelated.com/a','../index.html','football.html#bad%20key'])assert.equal(C.route(href),null,href)
});
test('Search ranks exact titles, category, accent normalization and complete terms',()=>{
 const rows=C.combine([{kind:'Player',title:'Nikola Jokić',detail:'NBA · DEN',href:'sports-center.html?view=player&league=NBA&team=DEN&name=Nikola%20Joki%C4%87'}, {kind:'Article',title:'Nikola Jokić story',detail:'NBA',href:'https://thefullscope.substack.com/p/sample'},{kind:'Team',title:'Denver Nuggets',detail:'NBA DEN',href:'sports-center.html?view=team&league=NBA&team=DEN'}]);
 assert.equal(C.search(rows,'nikola jokic')[0].kind,'Player');assert.equal(C.search(rows,'nikola jokic','Article')[0].kind,'Article');assert.equal(C.search(rows,'NBA DEN','Team')[0].title,'Denver Nuggets');assert.equal(C.search(rows,'far away').length,0)
});
test('Player and team catalog uses existing published roster snapshot without synthetic identities',()=>{
 const rows=C.combine(C.roster({NBA:{teams:{SAS:{name:'San Antonio Spurs',roster:[{name:'Fixture Player',id:'Fixture Player',pos:'C'}]}}},NFL:{teams:{DAL:{name:'Dallas Cowboys',roster:[{name:'Fixture QB',id:'1234',pos:'QB'}]}}}}));
 assert.equal(rows.filter(r=>r.kind==='Team').length,2);assert.equal(rows.filter(r=>r.kind==='Player').length,2);assert.match(rows.find(r=>r.title==='Fixture QB').href,/id=1234/);assert.doesNotMatch(rows.find(r=>r.title==='Fixture Player').href,/id=/)
});
test('Recent and favorite shortcuts use isolated bounded local storage; ignore private routes and malformed data',()=>{
 const m=new Map([['scopeManager','fixture-private']]),s={getItem:k=>m.get(k),setItem:(k,v)=>m.set(k,v)},row={kind:'Team',title:'Test Team',detail:'NBA',href:'sports-center.html?view=team&team=SAS'};
 assert.equal(C.addRecent(s,row),true);C.addRecent(s,row);assert.equal(C.read(s,'scopeNavRecentV1').length,1);C.toggleFavorite(s,row);assert.equal(C.read(s,'scopeNavFavoriteV1').length,1);C.toggleFavorite(s,row);assert.equal(C.read(s,'scopeNavFavoriteV1').length,0);assert.equal(C.addRecent(s,{...row,href:'admin.html'}),false);assert.equal(m.get('scopeManager'),'fixture-private');C.save(s,'scopeNavRecentV1',Array.from({length:30},(_,i)=>({...row,title:'Team '+i,href:'sports-center.html?view=team&team=T'+i})));assert.equal(C.read(s,'scopeNavRecentV1').length,20)
});
test('Actual game links preserve exact league, date and identifier, no fabricated game',()=>{
 const g={id:'123',s:'NFL',phase:'pre',a:'DAL',b:'NE',tip:'2027-01-01T01:00:00Z'};
 assert.equal(C.item(C.game(g)).href,'./sports-studio.html?view=prime&league=NFL&day=2026-12-31&game=123');assert.equal(C.game({...g,id:'secret'}),null);assert.equal(C.game({...g,tip:'bad'}),null)
});
test('All new feature links remain valid, catalog omits private admin routes and exact duplicates',()=>{
 assert.equal(C.combine(C.extra).length,14);assert.equal(C.combine(C.extra,C.extra).length,14);assert.equal(C.combine(C.catalog([{name:'Private',group:'Staff',route:'admin.html'}])).length,0)
});

test('Existing film references surface only movie titles and verified source routes, never clue text',()=>{const rows=C.combine(C.movieReferences({movies:[['Private test clue','Fixture Film','1999','Comedy','Actor','https://www.rottentomatoes.com/m/fixture_film'],['Other clue','Bad Source','2020','Drama','Actor','https://evil.test/m/film']]}));assert.equal(rows.length,1);assert.equal(rows[0].title,'Fixture Film');assert.ok(!JSON.stringify(rows).includes('Private test clue'));assert.equal(C.route('https://www.rottentomatoes.com/m/fixture_film?token=secret'),null)});
