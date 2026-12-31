const {test}=require('node:test'),a=require('node:assert/strict'),C=require('../scope-editorial-core.js');
const posts=[{title:'A story',slug:'a-story'},{title:'B story',slug:'b-story'},{title:'C story',slug:'c-story'}],today='2026-12-31';
const row=(p,count=20,extra={})=>({title:p.title,link:C.articleURL(p.slug),metric:'Unique readers',source:'Substack dashboard',start:'2026-12-01',end:'2026-12-30',count,...extra});
test('publisher source report covers exact verified catalog titles, slugs and same metric/period',()=>{
 const bad=[row(posts[2],7,{title:'Invented title'}),row(posts[2],99,{link:'https://other.test/p/c-story'}),row(posts[2],88,{source:'site clicks'}),row(posts[2],71,{metric:'Audio plays'}),row(posts[2],50,{start:'2026-11-01'}),row(posts[2],40,{count:-1}),row(posts[2],30,{count:1.3})];
 const groups=C.eligibleReports([row(posts[0],0),row(posts[1],21),...bad],posts);
 a.equal(groups.length,1);a.equal(groups[0].rows.length,2);const s=C.prepareSnapshot(groups[0],posts,today);
 a.equal(s.source,C.sourceLabel);a.deepEqual(s.articles,[{slug:'b-story',count:21},{slug:'a-story',count:0}]);
 a.equal(s.metric,'Unique readers');a.equal(s.coverage,'reported-catalog-articles');a.equal(s.approvedOn,today);
 a.equal(C.validateSnapshot(null,posts,today),null);
 a.equal(C.eligibleReports([row(posts[0]),row(posts[0],42),row(posts[1])],posts).length,0);
});
test('article views are separately labeled; tied counts share rank; unapproved and mixed data are invalid',()=>{
 const group=C.eligibleReports(posts.map(p=>row(p,18,{metric:'Article views'})),posts)[0];
 const s=C.prepareSnapshot(group,posts,today);
 a.equal(s.metric,'Article views');a.deepEqual(C.ranked(s,posts,today).map(r=>r.rank),[1,1,1]);
 for(const bad of [{...s,source:'site clicks'},{...s,metric:'Audio plays'},{...s,approvedOn:'2027-01-02'},{...s,end:'2026-02-31'},{...s,articles:[s.articles[0],s.articles[0]]},{...s,articles:[{slug:'unknown',count:200},s.articles[1]]},{...s,articles:[{...s.articles[0],count:'18'},s.articles[1]]}])a.equal(C.validateSnapshot(bad,posts,today),null);
 a.equal(C.articleSlug('https://thefullscope.substack.com/p/a-story?tracking=yes'),null);
 a.equal(C.articleSlug('https://user:password@thefullscope.substack.com/p/a-story'),null);
 a.equal(C.articleSlug('https://thefullscope.substack.com.evil.test/p/a-story'),null);
 a.equal(C.articleSlug(C.articleURL('a-story')),'a-story');
});
test('graphic layout wraps long original and unbroken link text locally',()=>{
 const lines=C.wrapText('a b c d LongUnbrokenSlug',x=>x.length,5);a.ok(lines.every(x=>x.length<=5));a.equal(lines.join('').replace(/\s/g,''),'abcdLongUnbrokenSlug');
});
