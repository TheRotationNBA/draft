
'use strict';
// Reapply metadata and the two narrow guide integrations on any merged checkout.
const BASE='https://therotationnba.github.io/draft/';
const descriptions={
  "football.html": "Explore live NBA and NFL scores, draft and trade simulators, daily fan games, fantasy leagues, film challenges and Nick Torrey’s original sports analysis.",
  "index.html": "Build your NBA roster with The Rotation’s two-round mock draft, trade machine, lottery simulator, player profiles and salary-cap tools.",
  "features.html": "Find every Full Scope experience, including NBA and NFL draft simulators, fantasy, live scores, sports trivia, film games, and fan challenges.",
  "scope-universe.html": "Explore basketball and football legends, franchise challenges, Nick Torrey’s editorial picks, and the End Credit Takes Film Room.",
  "sports-center.html": "Explore NBA and NFL team and player profiles, game-day results, sports news, rankings and interactive tools at The Full Scope HQ.",
  "sports-studio.html": "Explore The Full Scope’s NBA and NFL game center, playoff scenarios, draft stock, rivalries, predictions and franchise planning tools.",
  "stats.html": "Explore NBA and NFL standings, player leaders, team schedules and head-to-head comparisons using labeled data sources.",
  "standings.html": "Follow published NBA standings and draft-order projections, with lottery context and team records from The Rotation.",
  "playbook.html": "Play original sports strategy games, explore front-office challenges and practice sports trivia in The Full Scope Playbook.",
  "draft-duel.html": "Build competing NBA or NFL rosters in Draft Duel, a free five-round private fantasy draft game.",
  "gm-lab.html": "Try the Daily GM Lab and What If Lab: original NBA and NFL management puzzles and clearly labeled hypothetical scenarios.",
  "fan-lab.html": "Compare NBA and NFL players and make free device-local predictions with source-labeled sports statistics.",
  "movie-matchups.html": "Choose film bracket winners, rank your favorite movies and test your knowledge of Academy-recognized cast members and directors.",
  "scope-passport.html": "See your device-local achievements and personal records from Full Scope sports and film games, and export a shareable card.",
  "nick-debates.html": "Read selected Nick Torrey sports articles and consider your own take with private device-local debate polls.",
  "support.html": "Find The Rotation’s privacy information, account deletion instructions, community rules and support options."
};
const canonical=file=>BASE+(file==='index.html'?'index.html?sport=basketball':file);
const escaped=s=>s.replace(/&/g,'&amp;').replace(/"/g,'&quot;').replace(/</g,'&lt;').replace(/>/g,'&gt;');
function patch(file,source){
 if(Object.hasOwn(descriptions,file)){
  if(!/<title>[^<]+<\/title>/i.test(source))throw Error('Missing title in '+file);
  const title=source.match(/<title>([^<]+)<\/title>/i)[1].replace(/&amp;/g,'&');
  const head=source.slice(0,source.indexOf('<title>')+source.slice(source.indexOf('<title>')).indexOf('</title>')+8);
  // Existing metadata may follow title; inspect only the static document head, including implicit heads.
  const firstBody=source.search(/<body\b|<main\b|<header\b/i);
  const pre=source.slice(0,firstBody<0?Math.min(20000,source.length):firstBody);
  const lines=[];
  const meta=(name,value,property=false)=>{const attr=property?'property':'name';if(!new RegExp('<meta\\s[^>]*'+attr+'\\s*=\\s*["\']?'+name.replace(/[.*+?^$\x7b\x7d()|[\]\\]/g,'\\$&')+'(?=["\'\\s>])','i').test(pre))lines.push('<meta '+attr+'="'+name+'" content="'+escaped(value)+'">')};
  if(!/<link\s[^>]*rel\s*=\s*["']?canonical(?=["'\s>])/i.test(pre))lines.push('<link rel="canonical" href="'+canonical(file)+'">');
  meta('description',descriptions[file]);meta('og:type','website',true);meta('og:site_name','The Full Scope',true);meta('og:title',title,true);meta('og:description',descriptions[file],true);meta('og:url',canonical(file),true);meta('twitter:card','summary');
  if(lines.length)source=source.replace(/<\/title>/i,'</title>'+lines.join(''));
  if(file==='football.html'){
   const hook='<link rel="stylesheet" href="./scope-start.css?v=1"><script defer src="./scope-start.js?v=1"></script>';
   if(!source.includes('scope-start.js'))source=source.replace(/<\/html>/i,hook+'</html>');
   // Observed below the fold on the live home page; actual source is a square 1254px SVG.
   source=source.replace('<img src="./fullscope-fiesta.svg" alt="The Full Scope Sports Talk">','<img src="./fullscope-fiesta.svg" alt="The Full Scope Sports Talk" loading="lazy" decoding="async" width="1254" height="1254">');
  }
  if(file==='features.html'&&!source.includes('href="./start-here.html"')){
   const target=source.match(/<h1[^>]*>[^<]+<\/h1>/i);
   if(target)source=source.replace(target[0],target[0]+'<p><a href="./start-here.html">New here? Start with the welcome guide →</a></p>');
  }
  return source;
 }
 if(file==='rotation-worker.js'){
  source=source.replace(/const documents=new Set\(\[([^\]]+)\]\)/,(_,v)=>'const documents=new Set(['+v+(v.includes("'start-here.html'")?'':",'start-here.html'")+'])');
  source=source.replace(/const staticFiles=new Set\(\[([^\]]+)\]\)/,(_,v)=>'const staticFiles=new Set(['+v+(v.includes("'scope-start.js'")?'':",'scope-start.js','scope-start.css'")+'])');
  return source;
 }
 if(file==='entry.js'){
  if(source.includes('scopePrivateAccount'))return source;
  const expected="if(location.protocol==='https:'&&";
  if(!source.includes(expected))throw Error('Entry redirect changed; review private account exception');
  const prefix="const scopePrivateAccount=new URLSearchParams(location.search).get('account')==='manage';\nif(scopePrivateAccount){const meta=document.createElement('meta');meta.name='robots';meta.content='noindex,nofollow';document.head.append(meta)}\n";
  return prefix+source.replace(expected,"if(!scopePrivateAccount&&location.protocol==='https:'&&");
 }
 return source;
}
module.exports={BASE,descriptions,canonical,patch};
