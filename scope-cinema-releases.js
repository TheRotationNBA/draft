/* A curated, dated snapshot of US studio announcements; no external feed, keys, copied synopses, or posters. */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.ScopeCinemaReleases=api})(typeof window!=='undefined'?window:globalThis,function(){
'use strict';
const checked='2026-12-31';
const entries=[
 {
  "id": "river",
  "title": "River",
  "studio": "Universal Pictures",
  "date": "2027-01-15",
  "kind": "theatrical",
  "url": "https://www.universalpictures.com/movies/river/"
 },
 {
  "id": "painter",
  "title": "Painter",
  "studio": "20th Century Studios",
  "date": "2027-01-15",
  "kind": "streaming",
  "url": "https://www.20thcenturystudios.com/movies/painter",
  "platform": "Hulu on Disney+",
  "rating": "R"
 },
 {
  "id": "ice-age-boiling-point",
  "title": "Ice Age: Boiling Point",
  "studio": "Disney / 20th Century",
  "date": "2027-02-05",
  "kind": "theatrical",
  "url": "https://movies.disney.com/ice-age-boiling-point"
 },
 {
  "id": "comeback-king",
  "title": "The Comeback King",
  "studio": "Universal Pictures",
  "date": "2027-02-05",
  "kind": "theatrical",
  "url": "https://www.universalpictures.com/movies/the-comeback-king/"
 },
 {
  "id": "cocomelon",
  "title": "CoComelon: The Movie",
  "studio": "Universal Pictures",
  "date": "2027-02-19",
  "kind": "theatrical",
  "url": "https://www.universalpictures.com/movies/"
 },
 {
  "id": "gatto",
  "title": "Gatto",
  "studio": "Disney / Pixar",
  "date": "2027-03-05",
  "kind": "theatrical",
  "url": "https://movies.disney.com/gatto"
 },
 {
  "id": "exorcist-martyrs",
  "title": "The Exorcist: Martyrs",
  "studio": "Universal Pictures",
  "date": "2027-03-12",
  "kind": "theatrical",
  "url": "https://www.universalpictures.com/movies/the-exorcist-martyrs/"
 },
 {
  "id": "not-alone",
  "title": "Not Alone",
  "studio": "Universal Pictures",
  "date": "2027-04-16",
  "kind": "theatrical",
  "url": "https://www.universalpictures.com/movies/"
 },
 {
  "id": "dragon-2",
  "title": "How To Train Your Dragon 2",
  "studio": "Universal Pictures",
  "date": "2027-05-21",
  "kind": "theatrical",
  "url": "https://www.universalpictures.com/movies/"
 },
 {
  "id": "starfighter",
  "title": "Star Wars: Starfighter",
  "studio": "Disney / Lucasfilm",
  "date": "2027-05-28",
  "kind": "theatrical",
  "url": "https://movies.disney.com/star-wars-starfighter"
 },
 {
  "id": "shrek-5",
  "title": "Shrek 5",
  "studio": "Universal Pictures",
  "date": "2027-06",
  "kind": "theatrical",
  "url": "https://www.universalpictures.com/movies/"
 },
 {
  "id": "bluey-movie",
  "title": "The Bluey Movie",
  "studio": "Disney",
  "date": "2027-08-06",
  "kind": "theatrical",
  "url": "https://movies.disney.com/the-bluey-movie"
 },
 {
  "id": "mummy-book",
  "title": "The Mummy: Book of the Dead",
  "studio": "Universal Pictures",
  "date": "2027-10-15",
  "kind": "theatrical",
  "url": "https://www.universalpictures.com/movies/"
 },
 {
  "id": "frozen-3",
  "title": "Frozen 3",
  "studio": "Disney",
  "date": "2027-11-24",
  "kind": "theatrical",
  "url": "https://movies.disney.com/frozen-3"
 },
 {
  "id": "children-of-blood-and-bone",
  "title": "Children of Blood and Bone",
  "studio": "Paramount Pictures",
  "date": "2027-01-15",
  "kind": "theatrical",
  "url": "https://www.paramount.com/movies/children-of-blood-and-bone"
 },
 {
  "id": "the-rescue",
  "title": "The Rescue",
  "studio": "Paramount Pictures",
  "date": "2027-01-29",
  "kind": "theatrical",
  "url": "https://www.paramount.com/movies/the-rescue"
 },
 {
  "id": "k-pop-debut",
  "title": "K-POP: The Debut",
  "studio": "Paramount Pictures",
  "date": "2027-02-26",
  "kind": "theatrical",
  "url": "https://www.paramount.com/movies/k-pop-the-debut"
 },
 {
  "id": "sonic-4",
  "title": "Sonic the Hedgehog 4",
  "studio": "Paramount Pictures",
  "date": "2027-03-19",
  "kind": "theatrical",
  "url": "https://www.paramount.com/movies/sonic-the-hedgehog-4"
 },
 {
  "id": "play-house",
  "title": "Play House",
  "studio": "Focus Features",
  "date": "2027-04-02",
  "kind": "theatrical",
  "url": "https://www.focusfeatures.com/play-house"
 },
 {
  "id": "anything-but-ghosts",
  "title": "Anything But Ghosts",
  "studio": "Focus Features",
  "date": "2027-05-07",
  "kind": "theatrical",
  "url": "https://www.focusfeatures.com/anything-but-ghosts"
 },
 {
  "id": "day-drinker",
  "title": "Day Drinker",
  "studio": "Lionsgate",
  "date": "2027-03-26",
  "kind": "theatrical",
  "url": "https://www.lionsgate.com/"
 },
 {
  "id": "resurrection-part-one",
  "title": "The Resurrection of the Christ: Part One",
  "studio": "Lionsgate",
  "date": "2027-05-06",
  "kind": "theatrical",
  "url": "https://www.lionsgate.com/"
 }
];
const hosts=new Set(['www.universalpictures.com','movies.disney.com','www.20thcenturystudios.com','www.paramount.com','www.focusfeatures.com','www.lionsgate.com']);
function validDate(s){if(typeof s!=='string'||!/^\d{4}-\d{2}(?:-\d{2})?$/.test(s))return false;const full=s.length===7?s+'-01':s,parsed=new Date(full+'T00:00:00Z');return Number.isFinite(parsed.valueOf())&&parsed.toISOString().slice(0,10)===full}
function normalize(data){if(!Array.isArray(data))throw Error('Invalid release schedule');const ids=new Set(),titles=new Set();return data.map(x=>{
 const u=new URL(x.url),key=x.title?.toLowerCase();
 if(typeof x.id!=='string'||!x.id||ids.has(x.id)||typeof x.title!=='string'||!x.title||titles.has(key)||typeof x.studio!=='string'||!x.studio||!validDate(x.date)||!['theatrical','streaming'].includes(x.kind)||u.protocol!=='https:'||u.username||u.password||u.port||!hosts.has(u.hostname))throw Error('Invalid release entry');
 ids.add(x.id);titles.add(key);return {...x}
 }).sort((a,b)=>a.date.localeCompare(b.date)||a.title.localeCompare(b.title))}
function endOfDate(s){if(!validDate(s))throw Error('Invalid announced date');if(s.length===10)return s;const [y,m]=s.split('-').map(Number);return new Date(Date.UTC(y,m,0)).toISOString().slice(0,10)}
function formatDate(s){if(!validDate(s))return 'Date not confirmed';const monthOnly=s.length===7,day=monthOnly?s+'-01':s;return new Intl.DateTimeFormat('en-US',{timeZone:'UTC',year:'numeric',month:'long',...(!monthOnly?{day:'numeric'}:{})}).format(new Date(day+'T00:00:00Z'))+(monthOnly?' (day not announced)':'')}
function watchDate(x){return validDate(x.date)&&x.date.length===10?x.date:''}
function select(data,today,{month='all',kind='all',studio='all',query='',period='upcoming'}={}){if(!validDate(today)||today.length!==10)throw Error('Invalid reference date');const needle=String(query).toLowerCase().trim();return normalize(data).filter(x=>(period==='all'||endOfDate(x.date)>=today)&&(month==='all'||x.date.slice(0,7)===month)&&(kind==='all'||x.kind===kind)&&(studio==='all'||x.studio===studio)&&(!needle||[x.title,x.studio,x.platform||''].some(v=>v.toLowerCase().includes(needle))))}
function stale(today,asOf=checked){if(!validDate(today)||!validDate(asOf)||today.length!==10||asOf.length!==10)return true;const elapsed=(Date.parse(today+'T00:00:00Z')-Date.parse(asOf+'T00:00:00Z'))/86400000;return elapsed<0||elapsed>14}
return{checked,entries:normalize(entries),normalize,validDate,formatDate,endOfDate,watchDate,select,stale};
});
