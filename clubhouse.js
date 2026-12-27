;(()=>{
let cached,until=0
function crawl(anchor,next,stopped){
 let offset=0,last=0,track
 const paint=()=>{
 track=document.createElement('span')
 track.textContent=anchor.textContent
 track.style.cssText='display:inline-block;white-space:nowrap;width:max-content;max-width:none;will-change:transform'
 anchor.replaceChildren(track)
 offset=0;last=0
 }
 const observer=new MutationObserver(()=>{if(anchor.firstChild!==track)paint()})
 observer.observe(anchor,{childList:true});paint()
 function step(t){
 const dt=Math.min(64,t-(last||t));last=t
 if(!document.hidden&&!stopped()&&anchor.clientWidth&&!anchor.matches(':hover,:focus')&&!document.querySelector('dialog[open]')){
 offset+=dt*.055
 track.style.transform='translateX('+(-Math.max(0,offset-85))+'px)'
 if(offset>track.offsetWidth+90){offset=0;next()}
 }
 requestAnimationFrame(step)
 }
 requestAnimationFrame(step)
}
const tickerStyle=document.createElement('style')
tickerStyle.textContent='html body #gmTicker #wireStory,html body #home .wire a{display:block;min-width:0;overflow:hidden;white-space:nowrap;animation:none;text-overflow:clip}html body #gmTicker #wireStory:focus,html body #home .wire a:focus{overflow:auto}html body :is(#gmTicker,#home .wire) a:focus span,html body :is(#gmTicker,#home .wire):has(button[aria-label="Play headlines"]) a span{transform:none!important;white-space:normal!important;width:auto!important}#home .wire button{white-space:nowrap} @media(max-width:540px){#home .wire{flex-wrap:wrap}#home .wire a{flex-basis:100%;order:4}#home .wire small{margin-right:auto}}'
document.head.append(tickerStyle)
async function readWire(){
 if(!cached||Date.now()>until){
 until=Date.now()+600000
 cached=requestData('scope_news',{}).then(a=>a.filter(x=>/^https:\/\/news\.google\.com\/rss\/articles\//.test(x.link)&&x.title&&Date.now()-Date.parse(x.posted)<172800000)).catch(()=>{until=Date.now()+30000;return []})
 }
 return cached
}
function wireMenu(root,lg){
 const open=document.createElement('button')
 open.type='button';open.textContent='All news';root.append(open)
 open.onclick=async()=>{
 const dialog=document.createElement('dialog')
 dialog.setAttribute('aria-label','League news')
 dialog.style.cssText='background:#0a1422;color:#fff;border:1px solid #49707c;border-radius:16px;padding:20px;width:min(640px,94vw);max-height:85dvh;margin:auto;box-sizing:border-box;text-align:left;font:16px/1.45 system-ui;overflow:auto'
 dialog.innerHTML='<form method="dialog" style="float:right"><button>Close</button></form><h2 style="margin:0 0 12px">League news</h2><select aria-label="League"><option value="">Both leagues</option><option value="nba">NBA</option><option value="nfl">NFL</option></select> <select aria-label="News search"></select><p style="font-size:13px;color:#b7cbd9">Checked every 15 minutes. Insider searches include coverage by other publishers. Links open via Google News.</p><section>Loading headlines…</section>'
 document.body.append(dialog);dialog.onclose=()=>dialog.remove();dialog.showModal()
 const [league,filter]=dialog.querySelectorAll('select'),body=dialog.querySelector('section')
 league.value=lg||''
 for(const s of [league,filter])s.style.cssText='width:auto;max-width:100%;background:#19304b;color:white;border:1px solid #4b6577;padding:8px;border-radius:8px;margin:3px 0'
 const rows=await readWire()
 function list(){
 body.replaceChildren()
 for(const x of rows.filter(x=>(!league.value||x.league===league.value)&&(!filter.value||x.topic===filter.value)).sort((a,b)=>Date.parse(b.posted)-Date.parse(a.posted))){
 const a=document.createElement('a'),meta=document.createElement('small')
 a.target='_blank';a.rel='noopener noreferrer';a.href=x.link;a.style.cssText='display:block;padding:15px 0;border-top:1px solid #334458;color:white;font-weight:650;text-decoration:none'
 meta.style.cssText='display:block;color:#8ff8eb;margin-bottom:4px'
 meta.textContent=x.league.toUpperCase()+' · '+x.publisher+' · '+new Date(x.posted).toLocaleString(undefined,{month:'short',day:'numeric',hour:'numeric',minute:'2-digit'})
 a.append(meta,x.title);body.append(a)
 }
 if(!body.children.length)body.textContent='No recent headlines available for this search.'
 }
 function options(){
 filter.replaceChildren(new Option('All sources',''))
 for(const k of ['Shams Charania','Adam Schefter','Ian Rapoport','site:bleacherreport.com','site:espn.com','site:apnews.com','site:cbssports.com','site:nba.com','site:nfl.com']){
 if(league.value&&['Shams Charania','site:nba.com'].includes(k)&&league.value==='nfl'||league.value==='nba'&&['Adam Schefter','Ian Rapoport','site:nfl.com'].includes(k))continue
 filter.add(new Option(({'site:bleacherreport.com':'Bleacher Report','site:espn.com':'ESPN','site:apnews.com':'Associated Press','site:cbssports.com':'CBS Sports','site:nba.com':'NBA.com','site:nfl.com':'NFL.com'})[k]||k,k))
 }
 list()
 }
 options();league.onchange=options;filter.onchange=list
 }
}
;(()=>{
const home=document.getElementById('home')
const back=document.querySelector('#fanControls a[href="./football.html#home"]')
if(back){
 back.id='scopeBack'
 back.textContent='← Home'
 document.body.prepend(back)
}
const style=document.createElement('style')
style.textContent=`
@media(prefers-reduced-motion:no-preference){html:has(#home:not([hidden])){scroll-behavior:smooth}}
#scopeBack{display:flex;width:max-content;align-items:center;margin:8px 12px;padding:0 17px;min-height:44px;border-radius:10px;background:#88f8ed;color:#041d2e;font:800 16px system-ui;text-decoration:none}
#scopeBack:hover,#scopeBack:focus-visible{background:white}
body:has(#home:not([hidden])) #scopeBack{display:none}
body:has(#home:not([hidden])){background:radial-gradient(ellipse at 0 10%,#103d42,transparent 38%),radial-gradient(ellipse at 100% 18%,#491432,transparent 40%),#070d19}
body:has(#home:not([hidden])) main{padding:0 4%;max-width:1500px}
#home:not([hidden]){display:block;padding:0 0 32px;--mint:#84fae7;--pink:#ff72aa;--gold:#ffad65}
#home a{padding:0;font-size:inherit;color:inherit;text-decoration:none;transition:color .2s,transform .25s,box-shadow .25s}
#home a:hover{outline:0;color:var(--mint)}
#home :focus-visible{outline:3px solid var(--gold);outline-offset:3px}
#home .scopeRow{display:flex;align-items:center;justify-content:space-between;gap:16px;flex-wrap:wrap}
#home .brand{font:1000 italic clamp(20px,2.2vw,34px)/1 Arial;letter-spacing:-.05em}
#home .brand span,#home small{color:var(--mint)}
#home .links{display:flex;align-items:center;gap:clamp(12px,2vw,32px);font-weight:750;font-size:14px}
#home .scopeTop{padding:19px 0}
#home .pill{display:inline-block;background:var(--mint);color:#061527;border-radius:7px;font-weight:850;padding:12px 18px}
#home .pill:hover{background:white;color:#101523}
#home .wire{display:flex;align-items:center;gap:14px;border-block:1px solid #ffffff30;padding:7px 0;margin-bottom:20px}
#home small{font:850 12px/1.4 system-ui;letter-spacing:.15em;text-transform:uppercase}
#home .wire small{white-space:nowrap;color:var(--gold)}
#home .wire button{padding:4px 10px;background:transparent;color:white;border-color:#ffffff45;font-size:12px}
#home .wire a{overflow:hidden;text-overflow:ellipsis;white-space:nowrap;flex:1;font-size:14px}
#home .moving{animation:scopeIn .5s ease-out}
@keyframes scopeIn{from{transform:translateY(7px);opacity:.2}to{transform:none;opacity:1}}
#home .arena{position:relative;display:grid;grid-template-columns:1fr 1fr;isolation:isolate;border-radius:18px;overflow:hidden;background:#070e19;border:1px solid #ffffff38}
#home .lane{min-height:clamp(375px,36vw,550px);position:relative;display:flex;flex-direction:column;justify-content:flex-end;align-items:flex-start;padding:3vw;overflow:hidden;--accent:var(--gold);border-bottom:4px solid var(--accent)}
#home .lane:nth-child(2){align-items:flex-end;--accent:var(--mint)}
#home .lane:before,#home .lane:after{content:"";position:absolute;inset:0;z-index:-1;transition:transform .5s}
#home .scopeFantasy{display:flex;flex-wrap:wrap;align-items:center;gap:12px;padding:clamp(14px,2vw,26px);margin:18px 0;border-radius:18px;border:1px solid #79fff0;background:repeating-linear-gradient(120deg,#ffffff06 0 2px,transparent 2px 24px),linear-gradient(115deg,#113746,#1d1934 60%,#6c1d46)}
#home .scopeFantasy div{flex:1 1 310px}#home .scopeFantasy h2{font:1000 italic clamp(23px,3vw,43px)/1.1 system-ui;margin:4px 0;color:white}#home .scopeFantasy a{padding:12px 14px;background:#87f7e7;border-radius:10px;text-align:center;font-weight:900;color:#0c1623;flex:1 1 110px;max-width:245px;text-decoration:none;font:850 16px/1.25 system-ui}#home .scopeFantasy a:last-child{background:#ffc793}#home .scopeFantasy a:hover{background:white}
#home .links{flex-wrap:wrap;justify-content:center}#home .scopeFantasy a:focus-visible{outline:3px solid white}
#home .scopeFantasy{margin:18px 0 0;padding:14px 20px}
@media(max-width:740px){#home .scopeFantasy{gap:7px;padding:10px;text-align:center}#home .scopeFantasy div{flex-basis:100%}#home .scopeFantasy small{display:none}#home .scopeFantasy h2{font-size:22px;margin:0}#home .scopeFantasy a{padding:10px 4px;font-size:14px;max-width:none}}
#home .lane:before{background:url("https://images.unsplash.com/photo-1773161009810-3625731b769f?w=850&auto=format&q=85") center 12%/cover}
#home .lane:nth-child(2):before{background:url("https://images.unsplash.com/photo-1759022484952-b52cdb701708?w=850&auto=format&q=85") center 30%/cover}
#home .lane:after{background:linear-gradient(0deg,#080918 0%,transparent 65%),linear-gradient(to left,#070e19,transparent 55%)}
#home .lane:nth-child(2):after{background:linear-gradient(0deg,#080918 0%,transparent 65%),linear-gradient(to right,#070e19,transparent 55%)}
#home .lane:hover:before{transform:scale(1.045)}
#home .lane:focus-visible{outline-offset:-6px}
#home .lane b{font:1000 italic clamp(30px,4vw,64px)/1 Arial;letter-spacing:-.05em;margin:8px 0;color:white}
#home .lane small{color:var(--accent)}
#home .seal{position:absolute;left:50%;top:40%;transform:translate(-50%,-50%);width:32%;aspect-ratio:1;pointer-events:none;mask-image:radial-gradient(ellipse,#000 45%,transparent 71%);object-fit:cover}
#home .tag{position:absolute;top:73%;left:50%;transform:translateX(-50%);text-align:center;pointer-events:none}
#home .tag h1{font:900 italic clamp(14px,1.5vw,24px)/1 Arial;letter-spacing:-.025em;text-shadow:0 2px 6px #000}
#home .tag span{display:block;color:var(--pink);font:900 11px system-ui;letter-spacing:.27em;margin-top:6px}
#home .read{margin:18px 0 0;min-height:0;display:flex;flex-flow:row wrap;justify-content:space-between;align-items:center;padding:18px 24px;gap:6px;font-size:clamp(24px,3vw,44px);background:linear-gradient(115deg,#32142e,#8c2055),#571441}
#home .read:after{margin:0}
#home .block,#home #magazines{margin-top:42px;padding:30px 0 0;border-top:1px solid #ffffff30}
#home h2{font:1000 italic clamp(30px,4vw,60px)/1 Arial;letter-spacing:-.045em;margin:8px 0 16px}
#home .shelf,#home .stories{display:grid;grid-template-columns:repeat(4,1fr);gap:clamp(12px,2vw,28px);margin-top:18px}
#home .stories{grid-template-columns:repeat(3,1fr)}
#home .tile{display:block;min-width:0}
#home .tile img{display:block;width:100%;aspect-ratio:2/3;object-fit:cover;border-radius:9px;background:linear-gradient(130deg,#21385a,#431833);margin-bottom:12px;box-shadow:0 10px 22px #0006;transition:box-shadow .25s}
#home .tile:hover{transform:translateY(-4px)}
#home .tile:hover img,#home .read:hover{box-shadow:0 0 22px #6fffe94d}
#home .stories img{aspect-ratio:16/9}
#home .stories b{display:block;font-size:clamp(19px,1.7vw,27px);line-height:1.18;letter-spacing:-.02em;margin:6px 0}
#home .gm{margin-top:44px;padding:clamp(22px,4vw,55px);border-radius:14px;background:repeating-linear-gradient(120deg,transparent 0 27px,#ffffff08 28px 30px),linear-gradient(115deg,#0e4248,#151c32 60%,#591b41);border:1px solid #68efde80}
#home .gm a+a{background:var(--pink);margin-left:8px}
#home .movieTicket{display:grid;grid-template-columns:clamp(165px,18vw,232px) 1fr auto;align-items:center;gap:clamp(18px,3vw,50px);background:radial-gradient(ellipse at 88% 100%,#60192188,transparent 58%),linear-gradient(110deg,#000 20%,#170e14);border:1px solid #b88660;border-radius:16px;margin-top:25px;padding:0 3% 0 1%;color:#fff1d8;position:relative;isolation:isolate;overflow:hidden}
#home .movieTicket img{display:block;width:100%;border-radius:12px;mask-image:radial-gradient(ellipse,#000 62%,transparent 76%)}
#home .movieTicket small{color:#ffaf89}
#home .movieTicket b{display:block;font:700 clamp(26px,3.2vw,48px)/1.04 Georgia,serif;letter-spacing:-.035em;margin:10px 0}
#home .movieTicket em{display:block;font:normal 16px/1.5 system-ui;color:#e9dcd4;max-width:46ch}
#home .movieTicket .stub{display:flex;align-items:center;border-left:2px dashed #f5d4aa66;padding:22px 0 22px 2vw;align-self:stretch}
#home .stub strong{display:block;background:#ffe7bf;color:#330c10;font:850 15px system-ui;padding:14px 20px;border-radius:6px;letter-spacing:0}
#home .movieTicket:after{content:"";position:absolute;inset:0;background:linear-gradient(110deg,transparent 38%,#ffdbaf21 50%,transparent 62%);transform:translateX(-110%);pointer-events:none}
#home .movieTicket:is(:hover,:focus-visible){box-shadow:0 0 28px #f34d5033;border-color:#ffce91}
@media(prefers-reduced-motion:no-preference){#home .movieTicket:is(:hover,:focus-visible):after{transform:translateX(110%);transition:transform .9s ease}}
@media(max-width:820px){#home .movieTicket{grid-template-columns:30% 1fr;gap:14px;padding:16px}#home .movieTicket .stub{grid-column:1/-1;border-left:0;border-top:2px dashed #f5d4aa66;justify-content:center;padding:14px 0 0}#home .stub strong{width:100%;text-align:center}#home .movieTicket em{font-size:14px}#home .movieTicket small{font-size:10px}}
#home .bio{max-width:760px;font-size:18px;line-height:1.65}
#home .bottom{margin:40px 0 16px;border-top:1px solid #ffffff45;padding-top:24px}
#home .bottom .links{flex-wrap:wrap}
#home .credits{margin-top:22px;font-size:13px}
@media(max-width:950px){#home .scopeTop .links{order:3;width:100%;justify-content:space-between}#home .lane{min-height:335px}#home .seal{width:38%}#home .tag{top:67%}}
@media(max-width:370px){#home .scopeTop .brand{font-size:17px}#home .scopeTop .pill{font-size:12px;padding:10px}#home .scopeTop .links a{font-size:11px}}
@media(max-width:700px){
#home .scopeTop .links{gap:8px;font-size:12px}
#home .wire{gap:8px}#home .wire small{font-size:10px}
#home .pill{padding:11px 13px;font-size:14px}
#home .arena{grid-template-columns:1fr;overflow:visible;border:0;background:none;gap:12px;padding-top:62px}
#home .lane,#home .lane:nth-child(2){align-items:flex-start;padding:18px;border-radius:12px;min-height:210px}
#home .lane:before{background-position:center 15%}
#home .lane:nth-child(2):before{background-position:center 34%}
#home .lane:after,#home .lane:nth-child(2):after{background:linear-gradient(0deg,#060817ee,transparent 70%)}
#home .seal{top:24px;left:32px;width:76px}
#home .tag{top:2px;left:80px;transform:none;text-align:left}
#home .tag h1{font-size:21px}
#home .read{padding:16px}#home .read:after{font-size:10px}
#home .shelf{grid-template-columns:repeat(2,1fr)}
#home .stories{grid-template-columns:1fr;gap:26px}
#home .shelf small{font-size:10px;letter-spacing:.06em}
#home .block,#home #magazines{margin-top:26px;padding-top:20px}
}
@media(prefers-reduced-motion:reduce){#home * ,#home .lane:before{transition:none!important;animation:none!important}}
`
document.head.append(style)
if(!home)return
const media=["https://substack-post-media.s3.amazonaws.com/public/images/7e0f6fc2-ccf0-49aa-984b-24a3332d42e9_1024x1536.png","https://substack-post-media.s3.amazonaws.com/public/images/fc8e7435-5214-4795-88c6-a047e80145aa_1024x1536.png","https://substack-post-media.s3.amazonaws.com/public/images/2d6f344e-c3ff-43a7-b05d-95b20a674ace_1024x1536.png","https://substack-post-media.s3.amazonaws.com/public/images/d174210b-aa8a-473f-9807-2945c0a755e1_1024x1536.png","https://substack-post-media.s3.amazonaws.com/public/images/721b2f6a-64cf-4b58-be88-bb8cb8e4152c_1672x941.png","https://substack-post-media.s3.amazonaws.com/public/images/e240f47c-994e-4185-a84a-3f3fababf9a3_1254x1254.webp","https://substack-post-media.s3.amazonaws.com/public/images/d09a77ad-d326-4461-bdab-50cbf53dc4ea_1672x941.png"]
const base='https://thefullscope.substack.com'
const ext='target="_blank" rel="noopener noreferrer"'
const posts=[['The Curious Case of Chuba Hubbard','the-curious-case-of-chuba-hubbard','NFL · Dec 3, 2026'],['Guess Who’s Back, Back Again?','guess-whos-back-back-again','NBA · Nov 16, 2026'],['The Spurs Have Another Young Player Worth Watching','the-spurs-have-another-young-player','NBA · Oct 17, 2026']]
const linkedin=home.querySelector('.profiles a').href
const credits=home.querySelector('.credits')
const subscribe='<a class="pill" '+ext+' href="'+base+'/subscribe">Subscribe free →</a>'
const brand='<a class="brand" href="#home">THE FULL <span>SCOPE</span></a>'
home.innerHTML=`
<div class="scopeRow scopeTop">${brand}<div class="links" role="navigation" aria-label="Main"><a href="#home">Home</a><a href="./?sport=basketball">Basketball</a><a href="#draft">Football</a><a href="#fantasyLeagues" data-fantasy style="color:#88ffe8">Fantasy ↓</a><a href="#magazines">The Rotation</a><a href="#home" data-about>About</a></div>${subscribe}</div>
<div class="wire"><small>Sports wire</small><a href="https://www.espn.com/nba/" ${ext}>NBA news on ESPN →</a><button type="button">Pause</button></div>
<div class="arena" role="navigation" aria-label="Choose your sport">
<a class="lane" href="./?sport=basketball"><small>NBA</small><b>BASKETBALL</b><small>Enter →</small></a>
<a class="lane" href="#draft"><small>NFL</small><b>FOOTBALL</b><small>Enter →</small></a>
<img class="seal" src="./fullscope-fiesta.svg" alt="">
<div class="tag"><h1>THE FULL SCOPE <span>SPORTS TALK</span></h1></div></div>
<section id="fantasyLeagues" class="scopeFantasy"><div><small>BUILD YOUR LEAGUE</small><h2>OUR GM FANTASY</h2></div><a href="./?sport=basketball&amp;fantasy=1">Fantasy Basketball →</a><a href="./football.html?fantasy=1#draft">Fantasy Football →</a></section>
<a class="read" href="#magazines">THE ROTATION</a>
<div id="magazines"><small>The Full Scope &nbsp; / &nbsp; Monthly magazine</small><h2>THE ROTATION</h2>
<p>Choose an edition to read on Substack. A free subscription unlocks subscriber issues.</p>
<div class="shelf">${['December','November','October','September'].map((m,i)=>`<a class="tile" ${ext} href="${base}/p/the-rotation-vol-${4-i}"><img src="${media[i]}" alt="The Rotation · ${m} 2026"><small>Vol. 0${4-i} &nbsp; / &nbsp; ${m} →</small></a>`).join('')}</div></div>
<div class="block"><small>By Nick Torrey</small><div class="scopeRow"><h2>LATEST ARTICLES</h2><a href="${base}/archive" ${ext}>All articles →</a></div>
<div class="stories">${posts.map(([title,slug,date],i)=>`<a class="tile" href="${base}/p/${slug}" ${ext}><img loading="lazy" src="${media[i+4]}" alt=""><small>${date}</small><b>${title} →</b></a>`).join('')}</div></div>
<div class="gm scopeRow"><div><small>Draft & trade simulators</small><h2>PLAY OUR GM</h2><p>Pick your team. Make a trade. See who’s still on the board when you’re on the clock.</p></div><div><a class="pill" href="./?sport=basketball">NBA GM →</a><a class="pill" href="#draft">NFL GM →</a></div></div>
<div class="block" id="scopeAuthor" tabindex="-1"><small>Behind The Full Scope</small><h2>MEET NICK TORREY</h2>
<p class="bio">Nick Torrey started The Full Scope to take a closer look at the NBA and NFL. He writes about the San Antonio Spurs, the New England Patriots and players across both leagues, from overlooked prospects to veterans finding their game again.</p>
<div class="links"><a ${ext} href="${linkedin}">Nick on LinkedIn →</a><a ${ext} href="https://substack.com/@thefullscope">The Full Scope →</a></div>
<a class="movieTicket" href="https://endcredittakes.substack.com/" ${ext}><img src="./end-credit-takes.svg" alt="End Credit Takes"><span><small>Nick’s other Substack</small><b>After the final buzzer…</b><em>The lights dim. The trailers roll. Join Nick at End Credit Takes for his take on movies and TV.</em></span><span class="stub"><strong>Read End Credit Takes →</strong></span></a></div>
<div class="scopeRow bottom" role="contentinfo">${brand}<div class="links"><a href="#home">Back to top ↑</a><a href="#magazines">The Rotation</a><a ${ext} href="${linkedin}">LinkedIn →</a><a ${ext} href="${base}">Substack →</a></div>${subscribe}</div>`
const thumbnails=["https://substackcdn.com/image/fetch/$s_!E5qj!,w_320,h_213,c_fill,f_auto,q_auto:good,fl_progressive:steep,$fp_!0.26:0.2106!/https:%2F%2Fsubstack-post-media.s3.amazonaws.com%2Fpublic%2Fimages%2F7e0f6fc2-ccf0-49aa-984b-24a3332d42e9_1024x1536.png","https://substackcdn.com/image/fetch/$s_!Hmwj!,w_320,h_213,c_fill,f_auto,q_auto:good,fl_progressive:steep,g_auto/https:%2F%2Fsubstack-post-media.s3.amazonaws.com%2Fpublic%2Fimages%2Ffc8e7435-5214-4795-88c6-a047e80145aa_1024x1536.png","https://substackcdn.com/image/fetch/$s_!50NS!,w_320,h_213,c_fill,f_auto,q_auto:good,fl_progressive:steep,$fp_!0.5731:0.0206!/https:%2F%2Fsubstack-post-media.s3.amazonaws.com%2Fpublic%2Fimages%2F2d6f344e-c3ff-43a7-b05d-95b20a674ace_1024x1536.png","https://substackcdn.com/image/fetch/$s_!kSHB!,w_320,h_213,c_fill,f_auto,q_auto:good,fl_progressive:steep,g_auto/https:%2F%2Fsubstack-post-media.s3.amazonaws.com%2Fpublic%2Fimages%2Fd174210b-aa8a-473f-9807-2945c0a755e1_1024x1536.png","https://substackcdn.com/image/fetch/$s_!JYTq!,w_320,h_213,c_fill,f_auto,q_auto:good,fl_progressive:steep,$fp_!0.4221:0.5!/https:%2F%2Fsubstack-post-media.s3.amazonaws.com%2Fpublic%2Fimages%2F721b2f6a-64cf-4b58-be88-bb8cb8e4152c_1672x941.png","https://substackcdn.com/image/fetch/$s_!hGd7!,w_320,h_213,c_fill,f_auto,q_auto:good,fl_progressive:steep,g_auto/https:%2F%2Fsubstack-post-media.s3.amazonaws.com%2Fpublic%2Fimages%2Fe240f47c-994e-4185-a84a-3f3fababf9a3_1254x1254.webp","https://substackcdn.com/image/fetch/$s_!X2R2!,w_320,h_213,c_fill,f_auto,q_auto:good,fl_progressive:steep,g_auto/https:%2F%2Fsubstack-post-media.s3.amazonaws.com%2Fpublic%2Fimages%2Fd09a77ad-d326-4461-bdab-50cbf53dc4ea_1672x941.png"]
home.querySelectorAll('.tile img').forEach((img,i)=>{
 img.onerror=()=>{
  img.onerror=()=>{img.hidden=true;img.style.display='none'}
  img.style.objectFit='contain'
  img.src=thumbnails[i]
 }
})
if(credits){credits.insertAdjacentHTML('beforeend',' · Action photos via <a href="https://unsplash.com/photos/OMO6uwToK2k">Unsplash (basketball)</a> and <a href="https://unsplash.com/photos/v9PASz_C7o8">Unsplash (football)</a>.');home.append(credits)}
home.querySelector('[data-fantasy]').onclick=e=>{e.preventDefault();home.querySelector('#fantasyLeagues').scrollIntoView({block:'center'});home.querySelector('#fantasyLeagues a').focus({preventScroll:true})}
home.querySelector('[data-about]').onclick=e=>{e.preventDefault();const bio=home.querySelector('#scopeAuthor');bio.focus({preventScroll:true});bio.scrollIntoView()}
home.querySelectorAll('a[href="#home"]:not([data-about])').forEach(a=>a.addEventListener('click',()=>window.scrollTo(0,0)))
const wire=home.querySelector('.wire'),headline=wire.querySelector('a'),toggle=wire.querySelector('button')
let items=['nba','nfl'].map(k=>[k.toUpperCase()+' news on ESPN →','https://www.espn.com/'+k+'/']),pos=0
let paused=matchMedia('(prefers-reduced-motion: reduce)').matches
function label(){toggle.textContent=paused?'Play':'Pause';toggle.setAttribute('aria-label',toggle.textContent+' headlines')}
function show(){const [title,url]=items[pos];headline.textContent=title;headline.href=url;headline.classList.remove('moving');void headline.offsetWidth;headline.classList.add('moving')}
toggle.onclick=()=>{paused=!paused;label();if(!paused){pos=(pos+1)%items.length;show()}}
label()
crawl(headline,()=>{pos=(pos+1)%items.length;show()},()=>paused||home.hidden)
wireMenu(wire)
async function news(){
 if(home.hidden||document.hidden)return
 const rows=await readWire()
 if(rows.length){
 const leagues=['nba','nfl'].map(l=>rows.filter(x=>x.league===l))
 if(headline.matches(':hover,:focus'))return
 items=Array.from({length:Math.max(...leagues.map(a=>a.length))},(_,i)=>leagues.map(a=>a[i])).flat().filter(Boolean).map(x=>[x.league.toUpperCase()+' · '+x.publisher+' — '+x.title,x.link]);pos=0;show();return
 }
 const feeds=await Promise.all(['basketball/nba','football/nfl'].map(async (path,i)=>{
 try{
 const r=await fetch('https://site.api.espn.com/apis/site/v2/sports/'+path+'/news?limit=5',{credentials:'omit',signal:AbortSignal.timeout(8000)})
 const json=await r.json()
 const articles=json.articles.filter(a=>a.headline&&Date.now()-Date.parse(a.published)<172800000&&/^https:\/\/([\w-]+\.)*espn\.com\//i.test(a.links?.web?.href)).map(a=>[path.slice(-3).toUpperCase()+'  /  '+a.headline,a.links.web.href])
 if(articles.length)return articles
 }catch{}
 return [[i?'NFL news on ESPN →':'NBA news on ESPN →','https://www.espn.com/'+path.slice(-3)+'/']]
 }))
 if(headline.matches(':hover,:focus'))return
 items=Array.from({length:5},(_,i)=>feeds.map(f=>f[i])).flat().filter(Boolean);pos=0;show()
}
news();setInterval(news,900000)
new MutationObserver(()=>{if(!home.hidden)news()}).observe(home,{attributes:true,attributeFilter:['hidden']})
})();
(()=>{
'use strict'
const el=id=>document.getElementById(id),nfl=!!el('app'),sport=nfl?'NFL':'NBA',lg=sport.toLowerCase()
const bar=el('fanControls')
if(!bar)return
const css=document.createElement('style')
css.textContent=`
#fanControls{gap:6px}#fanControls button.playGM,#gmroom button.hot{color:#060d18;background:linear-gradient(110deg,#71ffe3,#72caff);font-weight:900;border-color:#60edff}
#gmroom{background:radial-gradient(ellipse at top left,#182e49,transparent 55%),#080d19;color:#fff;border:1px solid #58708a;border-radius:18px;width:min(700px,94vw);padding:18px;max-height:88dvh;margin:auto;box-sizing:border-box;font:15px/1.5 system-ui}
#gmroom::backdrop{background:#020617dc;backdrop-filter:blur(5px)}
#gmroom h2{font:950 italic clamp(24px,5vw,38px)/1.05 Arial;letter-spacing:-1px;margin:14px 0;color:#fff}
#gmroom .lbl,#gmTicker strong{font-weight:900;letter-spacing:.12em;color:#68ffeb;font-size:12px}
#gmroom button,#gmroom input,#gmroom a.gmLink,#gmTicker button{background:#15243c;color:white;border:1px solid #4e637e;border-radius:9px;font:700 14px system-ui;padding:11px;cursor:pointer;min-height:40px;width:auto;box-sizing:border-box}
#gmroom button:disabled{opacity:.55;cursor:default}
#gmroom button:hover,#gmTicker button:hover{border-color:#fff}
#gmroom .gmrow,#gmroom .gmbar{display:flex;flex-wrap:wrap;align-items:center;gap:7px;margin:10px 0}
#gmroom .gmrow strong{width:45px}
#gmroom .gmrow button{flex:1;min-width:0;padding:10px 3px;font-size:13px}
#gmroom .gmrow button b{display:block;color:#66ffef;margin:4px}
#gmroom .gmrow button[aria-pressed=true]{background:#452342;box-shadow:inset 0 0 0 2px #ff569f;border-color:#ff569f}
#gmroom #gmStatus{color:#ffbd78;overflow-wrap:anywhere}
#gmroom .gmstats{background:#050c18;padding:13px;border-left:4px solid #ff3891;margin:14px 0;font-weight:bold}
#gmroom p{font-size:14px;color:#dae6f7}
#gmroom #gmKey{display:block;width:100%;cursor:text}
#gmroom canvas{width:min(100%,380px);display:block;margin:12px auto;border-radius:12px}
#gmTicker{display:flex;align-items:center;gap:9px;background:#0c1727;border:1px solid #2c435a;padding:7px 11px;border-radius:10px;margin:6px auto 14px;max-width:1180px;text-align:left}
#gmTicker a{flex:1;min-width:0;overflow:hidden;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;color:#e0eeff;text-decoration:none;font:600 13px/1.45 system-ui}
#gmTicker a:hover{text-decoration:underline}#gmTicker button{padding:6px;font-size:12px}
@media(max-width:520px){#gmroom{padding:12px}#gmroom .gmrow{gap:4px}#gmroom .gmrow strong{width:100%}#gmTicker{flex-wrap:wrap}#gmTicker a{flex-basis:100%;order:3;-webkit-line-clamp:3}#gmTicker strong{margin-right:auto}#fanControls button,#fanControls a{padding:7px 8px;font-size:12px}}
`
document.head.append(css)
bar.insertAdjacentHTML('afterbegin','<button class="playGM" id="gmPlay">GM Challenge</button><button id="gmCards">Report cards</button><button id="gmSave">Cloud saves</button>')
bar.insertAdjacentHTML('afterend',`<div id="gmTicker"><strong>${sport} WIRE</strong><a id="wireStory" target="_blank" rel="noopener" href="https://www.espn.com/${lg}/transactions">View transactions on ESPN →</a><button id="wirePause" hidden>Pause</button><button id="wireNext" hidden>Next →</button></div>`)
const dlg=document.createElement('dialog')
dlg.id='gmroom';dlg.setAttribute('aria-labelledby','gmTitle')
dlg.innerHTML='<button style="float:right" id="gmClose">Close ×</button><span class="lbl">THE FULL SCOPE &nbsp; / &nbsp; '+sport+'</span><h2 id="gmTitle"></h2><div id="gmBody"></div><p id="gmStatus" role="status"></p>'
document.body.append(dlg)
el('gmClose').onclick=()=>dlg.close()
const status=v=>el('gmStatus').textContent=v
function openRoom(title,html){
 if(nfl)stop();else pauseDraft()
 el('gmTitle').textContent=title;el('gmBody').innerHTML=html;status('')
 if(!dlg.open)dlg.showModal()
 dlg.scrollTop=0
}
let feeds=[],ix=0,paused=matchMedia('(prefers-reduced-motion: reduce)').matches
function headline(){
 const row=feeds[ix];if(!row)return
 el('wireStory').textContent=row[0]+' · '+row[1]+' — '+row[2]
 el('wireStory').href=row[3]||'https://www.espn.com/'+lg+'/transactions'
 el('wireStory').title=el('wireStory').textContent
 el('wirePause').hidden=el('wireNext').hidden=false
 el('wirePause').textContent=paused?'Play':'Pause';el('wirePause').setAttribute('aria-label',paused?'Play headlines':'Pause headlines')
}
wireMenu(el('gmTicker'),lg)
async function refresh(){
 const stories=(await readWire()).filter(x=>x.league===lg).map(x=>[new Date(x.posted).toLocaleDateString(undefined,{month:'short',day:'numeric'}),x.publisher,x.title,x.link])
 if(stories.length){feeds=stories;ix=0;headline()}
 for(const url of ['https://raw.githubusercontent.com/TheRotationNBA/draft/main/scope-wire.json','./scope-wire.json']){
 try{
 const r=await fetch(url,{cache:'no-cache',signal:AbortSignal.timeout(6000)})
 const a=(await r.json())[lg]
 if(!a?.length)continue
 feeds=stories.length?stories.flatMap((x,j)=>j%3===2&&a[Math.floor(j/3)]?[x,a[Math.floor(j/3)]]:[x]):a;ix=0;headline();return
 }catch{}
 }
}
el('wireNext').onclick=()=>{if(feeds.length){ix=(ix+1)%feeds.length;headline()}}
el('wirePause').onclick=()=>{paused=!paused;headline()}
crawl(el('wireStory'),()=>el('wireNext').click(),()=>!feeds.length||paused||document.documentElement.classList.contains('paused'))
setInterval(()=>{if(!document.hidden&&!paused)refresh()},900000)
refresh()
const positions=nfl?['QB','WR','OT','EDGE','CB']:['PG','SG','SF','PF','C']
const styles=nfl?['Arm • Reads • Legs','Speed • Hands • Size','Anchor • Power • Feet','Burst • Motor • Power','Press • Range • Zone']:['Creator • Floor general • Stopper','Slasher • Two-way • Shooter','Scorer • Wing • Defender','Stretch • Switch • Glass','Star • Roller • Rim']
const cost=[29,19,11,27,23,13,31,18,10,25,21,12,32,20,9],attack=[19,13,7,17,11,9,18,10,5,13,9,6,16,12,4],cover=[10,12,9,13,16,6,15,13,10,17,16,11,18,12,12]
let choices=Array(5).fill(-1),key='fullscope-contest-'+lg
try{const saved=localStorage.getItem(key);if(/^[012]{5}$/.test(saved))choices=saved.split('').map(Number)}catch{}
function slot(i,v){return nfl?14-3*i-v:3*i+v}
function totals(){
 let a=0,b=0,c=0
 choices.forEach((v,i)=>{if(v>=0){let j=slot(i,v);a+=attack[j];b+=cover[j];c+=cost[j]}})
 return {a,b,c,score:a+b+Math.min(a,b),valid:c<=100&&!choices.includes(-1)}
}
function tally(){
 const {a,b,c,score,valid}=totals()
 el('gmStats').textContent=c+'/100 credits · '+a+' impact · '+b+' reliability · '+score+' pts'+(c>100?' · Over by '+(c-100):'')
 el('gmSubmit').disabled=el('gmPoster').disabled=!valid
 for(const btn of dlg.querySelectorAll('[data-role]'))btn.setAttribute('aria-pressed',choices[btn.dataset.role]===+btn.dataset.choice)
 if(valid)try{localStorage.setItem(key,choices.join(''))}catch{}
 status('')
}
function challenge(){
 openRoom('BUILD YOUR FIVE',`<p>${nfl?'Choose five franchise cornerstones':'Build a starting five'} for 100 credits. Pick one profile per row. Score both ratings plus a bonus equal to the lower total. These are game ratings.</p><div class="lbl">CREDITS &nbsp; / &nbsp; IMPACT + RELIABILITY</div>`+positions.map((p,i)=>'<div class="gmrow"><strong>'+p+'</strong>'+styles[i].split(' • ').map((name,v)=>{let j=slot(i,v);return '<button data-role="'+i+'" data-choice="'+v+'">'+name+'<b>'+cost[j]+' cr</b>'+attack[j]+' + '+cover[j]+'</button>'}).join('')+'</div>').join('')+`<div class="gmstats" id="gmStats"></div><div class="gmbar"><button class="hot" id="gmSubmit">Post score</button><button id="gmPoster">Make card</button><button id="gmRank">All-time standings</button><button id="gmClear">Reset</button></div><p>Posting shares your best score publicly under a generated GM number for this browser. No name or email. One best per sport per browser ID.</p>`)
 for(const btn of dlg.querySelectorAll('[data-role]'))btn.onclick=()=>{choices[btn.dataset.role]=+btn.dataset.choice;tally()}
 el('gmClear').onclick=()=>{choices.fill(-1);try{localStorage.removeItem(key)}catch{}tally()}
 el('gmRank').onclick=()=>leagueTable(false)
 el('gmSubmit').onclick=()=>leagueTable(true)
 el('gmPoster').onclick=()=>poster('GM CHALLENGE',totals().score+' PTS',positions.map((p,i)=>p+'   /   '+styles[i].split(' • ')[choices[i]]+'   ·   '+cost[slot(i,choices[i])]+' credits'),challenge)
 tally()
}
function weekly(){
 const day=86400000,start=Math.floor((Date.now()-Date.UTC(1970,0,5))/(7*day))
 const monday=new Date(Date.UTC(1970,0,5)+start*7*day).toISOString().slice(0,10)
 const budget=88+(start*7)%19,boost=start%5
 const storeKey='scope-week-'+lg+'-'+monday
 const picks=Array(5).fill(-1)
 let best=0
 try{const val=JSON.parse(localStorage.getItem(storeKey));if(/^[012]{5}$/.test(val?.line))picks.splice(0,5,...val.line.split('').map(Number))}catch{}
 function score(line){
  let a=0,b=0,c=0,bonus=0
  line.forEach((v,i)=>{if(v<0)return;const j=slot(i,v);a+=attack[j];b+=cover[j];c+=cost[j];if(i===boost)bonus=attack[j]+cover[j]})
  return {c,points:a+b+Math.min(a,b)+bonus,valid:!line.includes(-1)&&c<=budget}
 }
 let max=0
 for(let n=0;n<243;n++){
  const result=score(n.toString(3).padStart(5,'0').split('').map(Number))
  if(result.valid)max=Math.max(max,result.points)
 }
 const goal=Math.ceil(max*.96)
 openRoom('WEEKLY CHALLENGE','<p>Week of '+monday+' · Resets Mondays at 00:00 UTC.</p><p>Build five for '+budget+' credits. Reach '+goal+' points. Add impact and reliability, then add the lower total and both ratings from your '+positions[boost]+' again.</p>'+positions.map((pos,i)=>'<div class="gmrow"><strong>'+pos+(i===boost?' ×2':'')+'</strong>'+styles[i].split(' • ').map((name,v)=>{const j=slot(i,v);return '<button data-role="'+i+'" data-choice="'+v+'">'+name+'<b>'+cost[j]+' cr</b>'+attack[j]+' + '+cover[j]+'</button>'}).join('')+'</div>').join('')+'<div id="weekScore" class="gmstats" aria-live="polite"></div><div class="gmbar"><button class="hot" id="weekCard">Make results card</button><button id="weekReset">Reset lineup</button></div><p>Best lineup saved on this browser when storage is available. Share your card to challenge a friend.</p>')
 function draw(){
  const result=score(picks)
  if(result.valid&&result.points>best){
   best=result.points
   try{localStorage.setItem(storeKey,JSON.stringify({line:picks.join('')}))}catch{}
  }
  dlg.querySelectorAll('[data-role]').forEach(b=>b.setAttribute('aria-pressed',picks[b.dataset.role]===+b.dataset.choice))
  el('weekScore').textContent=result.c+'/'+budget+' credits · '+result.points+' pts · Best '+best+' · '+(result.c>budget?'Over budget':!result.valid?'Complete the lineup':result.points>=goal?'Challenge cleared!':(goal-result.points)+' to target')
  el('weekCard').disabled=!result.valid
 }
 dlg.querySelectorAll('[data-role]').forEach(b=>b.onclick=()=>{picks[b.dataset.role]=+b.dataset.choice;draw()})
 el('weekReset').onclick=()=>{picks.fill(-1);draw()}
 el('weekCard').onclick=()=>poster('WEEK OF '+monday,score(picks).points+' PTS',['Target '+goal+' · '+score(picks).c+'/'+budget+' credits',...positions.map((pos,i)=>pos+(i===boost?' ×2':'')+' / '+styles[i].split(' • ')[picks[i]])],weekly)
 draw()
}
el('gmPlay').insertAdjacentHTML('afterend','<button id="gmWeekly">Weekly challenge</button>')
el('gmWeekly').onclick=weekly
el('gmPlay').onclick=challenge
async function leagueTable(post){
 if(post&&!totals().valid)return
 let params={league_id:sport}
 try{
 if(post){
 let ticket=localStorage.getItem('scopeGMid')
 if(!ticket){ticket=Array.from(crypto.getRandomValues(new Uint8Array(32)),x=>x.toString(16).padStart(2,'0')).join('');localStorage.setItem('scopeGMid',ticket)}
 params={...params,ticket,lineup:choices.join('')}
 }
 status('Checking standings…')
 const r=await requestData('rotation_contest',params)
 if(!dlg.open||!el('gmRank'))return
 if(post)localStorage.setItem('scopeGMname',r.mine)
 openRoom('ALL-TIME STANDINGS','<p>Top 25 · '+sport+' GM Challenge · best score per browser ID. Equal scores are ordered by first achievement.</p><div id="gmRanks"></div><button class="hot" id="gmBack">Back to challenge</button>')
 const me=localStorage.getItem('scopeGMname')
 if(me)el('gmRanks').textContent='You · GM '+me+(post?' · Scored '+r.points:'')
 if(!r.leaders.length)el('gmRanks').textContent='Be the first to post a score.'
 r.leaders.forEach(([id,score],i)=>{let row=document.createElement('p');row.textContent='#'+(i+1)+'    GM '+id+'    ·    '+score+' pts';if(id===me)row.style.color='#61ffe4';el('gmRanks').append(row)})
 el('gmBack').onclick=challenge
 }catch{status('Standings unavailable. Check your connection and browser storage. Your lineup is still here.')}
}
function poster(title,hero,lines,back){
 openRoom('YOUR REPORT CARD','<canvas width="1080" height="1350" aria-label="Report card"></canvas><div class="gmbar"><button id="gmDown" class="hot">Download PNG</button><button id="gmShare">Share</button><button id="gmBack">Back</button></div>')
 const canvas=dlg.querySelector('canvas'),c=canvas.getContext('2d')
 const pink=nfl?'#ff4199':'#ff314d',accent=nfl?'#5affe1':'#ffbd63'
 let grad=c.createLinearGradient(0,0,1080,1350);grad.addColorStop(0,nfl?'#0c5852':'#621e31');grad.addColorStop(.38,'#091125');grad.addColorStop(1,'#03060e')
 c.fillStyle=grad;c.fillRect(0,0,1080,1350)
 c.strokeStyle='#ffffff12';c.lineWidth=3
 for(let x=-1700;x<1180;x+=56){c.beginPath();c.moveTo(x,1350);c.lineTo(x+1030,0);c.stroke()}
 c.save();c.translate(905,250);c.rotate(-.55);c.strokeStyle=accent;c.lineWidth=13;c.globalAlpha=.42
 c.beginPath();c.ellipse(0,0,nfl?255:204,nfl?147:204,0,0,Math.PI*2);c.stroke()
 if(nfl){c.beginPath();c.moveTo(-130,0);c.lineTo(130,0);for(let x=-104;x<=104;x+=35){c.moveTo(x,-29);c.lineTo(x,29)}c.stroke()}
 else{c.beginPath();c.moveTo(-204,0);c.lineTo(204,0);c.moveTo(0,-204);c.lineTo(0,204);for(let d of [-1,1]){c.moveTo(d*128,-157);c.quadraticCurveTo(d*10,0,d*128,157)}c.stroke()}c.restore()
 const txt=(v,x,y,sz,col='#fff',max=944)=>{c.font='900 '+sz+'px Arial';c.fillStyle=col;c.fillText(String(v),x,y,max)}
 c.fillStyle=accent;c.fillRect(0,0,1080,18)
 txt(nfl?'THE FULL SCOPE   /   NFL':'THE ROTATION   /   NBA',68,105,39,accent)
 txt(title,68,205,65);txt(hero,60,383,144,'white',930)
 c.fillStyle=pink;c.fillRect(68,436,944,10)
 lines.slice(0,8).forEach((line,i)=>{
 c.fillStyle=i%2?'#182340':'#111c33';c.fillRect(68,478+i*84,944,79)
 const t=String(line);txt(t.length>52?t.slice(0,51)+'…':t,90,530+i*84,36,i===0?accent:'#fff',895)
 })
 txt('SIMULATION   /   THE FULL SCOPE',68,1227,29,accent)
 txt('therotationnba.github.io/draft/',68,1290,39)
 el('gmBack').onclick=back
 const file=lg+'-gm-card.png'
 el('gmDown').onclick=()=>{const a=document.createElement('a');a.href=canvas.toDataURL();a.download=file;a.click()}
 el('gmShare').onclick=()=>canvas.toBlob(async blob=>{
 try{const files=[new File([blob],file,{type:'image/png'})];if(navigator.canShare?.({files}))await navigator.share({files,title});else{el('gmDown').click();status('Downloaded for sharing.')}}catch(e){if(e.name!=='AbortError')status('Use Download PNG to share this card.')}
 })
}
function cards(){
 const teams=nfl?[...new Set(owners.slice(0,historyP.length))]:[...new Set(s.picks.filter(x=>x.player).map(x=>x.owner))]
 openRoom('REPORT CARDS','<p>Choose a team with at least one draft pick or share the grades from your most recent completed trade.</p><div class="gmbar"><select aria-label="Report team" id="gmTeam"></select><button class="hot" id="gmDraftCard">Draft grades</button><button id="gmDealCard">Trade grades</button></div><p>Cards include up to eight highlights. Review the image before sharing.</p>')
 let field=el('gmTeam')
 teams.forEach(k=>field.add(new Option(k,k)))
 const t=nfl?mine:s.control[0];if(teams.includes(t))field.value=t
 function breakdown(){
  const k=field.value
  const rows=nfl?historyP.flatMap((n,i)=>owners[i]===k?[{name:B[n][0],n:i+1,delta:i-n}]:[]):s.picks.filter(p=>p.owner===k&&p.player&&s.players.includes(p.player)).map(p=>({name:p.player.split(' — ')[0],n:p.n,delta:p.n-s.players.indexOf(p.player)-1}))
  if(!rows.length)return []
  rows.sort((a,b)=>b.delta-a.delta)
  const best=rows[0],reach=rows.at(-1)
  const needs=nfl?Object.values(needsFor(k)).filter(x=>x.score>0).sort((a,b)=>b.score-a.score).map(x=>x.g):Object.entries(depth(k)).filter(([role,count])=>count<(role==='C'?3:6)).sort((a,b)=>a[1]/(a[0]==='C'?3:6)-b[1]/(b[0]==='C'?3:6)).map(([role])=>role)
  return ['Best value · '+(best.delta>0?'#'+best.n+' '+best.name+' (+'+best.delta+')':'None below board rank'),'Biggest reach · '+(reach.delta<0?'#'+reach.n+' '+reach.name+' ('+reach.delta+')':'None above board rank'),'Depth needs · '+(needs.slice(0,3).join(', ')||'Targets covered')]
 }
 const notes=document.createElement('div')
 field.closest('.gmbar').after(notes)
 field.onchange=()=>{
  notes.replaceChildren()
  for(const line of breakdown()){const p=document.createElement('p');p.textContent=line;notes.append(p)}
  if(!field.value)notes.textContent='Make a pick to unlock team analysis.'
  else notes.append('Value compares pick number with board rank. Needs reflect simulated roster depth.')
 }
 field.onchange()
 el('gmDraftCard').onclick=()=>{
 const k=field.value;if(!k)return status('Draft a player first.')
 let picks=nfl?historyP.flatMap((n,i)=>owners[i]===k?[[n,i]]:[]):s.picks.filter(p=>p.owner===k&&p.player&&s.players.includes(p.player))
 if(!picks.length)return status('No graded picks for this team.')
 const v=picks.map(p=>nfl?pickScore(p[1],p[0]):nbaPickScore(p))
 poster('2027 DRAFT   /   '+k,'GRADE '+grade(v.reduce((a,b)=>a+b,0)/v.length),breakdown().concat(picks.map((p,i)=>nfl?'#'+(p[1]+1)+'   '+B[p[0]][0]+' · '+B[p[0]][1]+'   /   '+grade(v[i]):'#'+p.n+'   '+p.player+'   /   '+grade(v[i]))),cards)
 }
 el('gmDealCard').onclick=()=>{
 const div=document.createElement('div')
 if(nfl)div.innerHTML=log[0]||''
 const text=nfl?div.textContent:s.history.at(-1)||''
 const rows=nfl?[...text.matchAll(/([A-Z]{2,3}) ([ABCDF]\+?) · (\d+) in \/ (\d+) out/g)].map(m=>m[1]+'   '+m[2]+'     '+m[3]+' in / '+m[4]+' out'):[...text.matchAll(/([A-Z]{3}) · Model grade ([ABCDF]\+?) · ([^(\n]+)/g)].map(m=>m[1]+'   '+m[2]+'     '+m[3])
 if(!rows.length)return status('Complete a graded trade first.')
 const assets=nfl?text.split(' · ').filter(x=>x.includes('→')).map(x=>x.split('→')[0].trim()):text.split('\n').filter(x=>x.includes('→'))
 poster(text.startsWith('Sandbox')?'SANDBOX TRADE':'TRADE GRADES',rows.length+' TEAMS',rows.concat(assets),cards)
 }
}
el('gmCards').onclick=cards
let session=null
const encode=a=>{let out='';for(let i=0;i<a.length;i+=8192)out+=String.fromCharCode(...a.subarray(i,i+8192));return btoa(out)}
const decode=x=>Uint8Array.from(atob(x),c=>c.charCodeAt(0))
function valid(d){
 const team=t=>typeof t==='string'&&Object.hasOwn(T,t)
 const pick=j=>Number.isInteger(j)&&j>=0&&j<B.length
 return d?.date===activeDate&&d.boardIds?.length===B.length&&d.boardIds.every((id,j)=>B[j][7]===id)&&team(d.mine)&&team(d.team)&&Array.isArray(d.owners)&&d.owners.length===P.length&&d.owners.every(team)&&[32,P.length].includes(d.limit)&&d.historyP.length<=d.limit&&new Set(d.historyP).size===d.historyP.length&&d.historyP.every(pick)&&d.pins.every(pick)&&['rank','balanced','need'].includes(d.strategy)&&d.moves.every(([id,t])=>Number.isInteger(id)&&team(t))&&Object.keys(T).every(t=>Number.isFinite(d.space[t]))&&d.notes.every(x=>typeof x==='string')
}
function cloud(){
 if(!nfl){const l=el('locker');for(let p=l;p;p=p.parentElement)if(p.tagName==='DETAILS')p.open=true;location.hash='saved';l.scrollIntoView({block:'center'});return}
 openRoom('FOOTBALL CLOUD SAVE',`<p>Create an encrypted copy of your draft and applied trades on Supabase. Keep the private code somewhere safe. Anyone with it can open or change this save.</p><p>On a second device, open the same roster date (${activeDate}), enter the code and select Restore. Updates are manual. Creating a new code leaves earlier saves intact.</p><input id="gmKey" type="password" autocomplete="off" aria-label="Private football code" placeholder="Private football code"><div class="gmbar"><button class="hot" id="gmNew">Create code</button><button id="gmCopy">Copy code</button><button id="gmRestore">Restore</button><button id="gmUpdate">Update</button><button id="gmDelete">Delete cloud copy</button></div>`)
 el('gmKey').value=session?.code||''
 el('gmCopy').onclick=async()=>{const f=el('gmKey');if(!f.value)return status('Create a code first.');try{await navigator.clipboard.writeText(f.value);status('Private code copied.')}catch{f.type='text';f.select();status('Copy the selected code manually.')}}
 for(const mode of ['New','Restore','Update','Delete'])el('gm'+mode).onclick=async()=>{
 const field=el('gmKey')
 try{
 let code=field.value.trim()
 if(mode==='New'){
 if(code&&!confirm('Create another save? Keep your old code for access.'))return
 code='NFL-'+encode(crypto.getRandomValues(new Uint8Array(32))).replaceAll('+','-').replaceAll('/','_').slice(0,43)
 }
 if(!/^NFL-[a-zA-Z0-9_-]{43}$/.test(code))return status('Enter the full NFL code.')
 if(['Update','Delete'].includes(mode)&&session?.code!==code)return status('Restore this code first.')
 dlg.querySelectorAll('button').forEach(b=>b.disabled=true)
 field.disabled=true;status('Connecting…')
 const bytes=decode(code.slice(4).replaceAll('-','+').replaceAll('_','/')+'=')
 const access_key=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(code))),i=>i.toString(16).padStart(2,'0')).join('')
 const key=await crypto.subtle.importKey('raw',bytes,'AES-GCM',false,['encrypt','decrypt'])
 if(mode==='Delete'){
 if(!confirm('Permanently delete this football cloud save?'))return status('Cancelled.')
 if(!await requestData('rotation_remove',{access_key,expected:session.rev}))throw Error('Deletion failed.')
 field.value='';session=null;return status('Cloud copy deleted.')
 }
 if(mode==='Restore'){
 const r=await requestData('rotation_sync',{access_key});if(!r)return status('Check the code.')
 const a=decode(r.body),raw=await crypto.subtle.decrypt({name:'AES-GCM',iv:a.slice(0,12)},key,a.slice(12))
 const d=JSON.parse(new TextDecoder().decode(raw))
 if(!valid(d))return status('This save needs a matching football roster and draft board.')
 if(!confirm('Replace the current simulation with this cloud copy? Your local save stays intact.'))return status('Cancelled.')
 recall(d);session={code,rev:r.rev};return dlg.close()
 }
 const iv=crypto.getRandomValues(new Uint8Array(12))
 const data=await crypto.subtle.encrypt({name:'AES-GCM',iv},key,new TextEncoder().encode(JSON.stringify(footballSnapshot())))
 const a=new Uint8Array(data.byteLength+12);a.set(iv);a.set(new Uint8Array(data),12)
 const r=await requestData('rotation_sync',{access_key,body:encode(a),expected:mode==='New'?0:session.rev})
 session={code,rev:r.rev};field.type='password';field.value=code;status('Saved version '+r.rev+'. Copy and keep your private code.')
 }catch(e){status(e.message||'Save unavailable. Try your local save.')}
 finally{field.disabled=false;dlg.querySelectorAll('button').forEach(b=>b.disabled=false)}
 }
}
el('gmSave').onclick=cloud
})()


;(()=>{
const nfl=document.querySelector('#app header')
const host=nfl||document.querySelector('header .hero')
if(!host)return
const css=document.createElement('style')
css.textContent=`
html body header:has(.hero),body #app header{background:radial-gradient(ellipse at 78% 65%,#164055a6,transparent 40%),repeating-linear-gradient(115deg,transparent 0 34px,#8efbea08 35px 36px),linear-gradient(105deg,#060e1c 45%,#101b31);position:relative}
header .hero{position:relative}
html body header .hero svg.emblem{right:1%;width:18%;top:49%}
header .scopeLeather{display:block;position:absolute;pointer-events:none;top:50%;transform:translateY(-50%);right:24%;width:min(18vw,254px);aspect-ratio:1;border-radius:50%;background:var(--realcourt) 25% 37%/287% auto no-repeat;box-shadow:0 16px 19px #0009,0 0 42px #ff8b3a38}
#app header .scopeLeather{right:6%;width:31%;aspect-ratio:4/3;border-radius:0;box-shadow:none;background:var(--realball) center/100% 100% no-repeat;clip-path:polygon(10% 81%,10.5% 71%,13% 59%,17% 47%,22% 37%,29% 27%,37% 18%,46% 11%,55% 7%,64% 5.8%,74% 5.8%,85% 8%,89% 10%,91% 15%,92% 22%,91% 33%,88% 46%,84% 57%,79% 66%,72% 75%,64% 82%,54% 88%,43% 91%,31% 93%,20% 92%,14% 90%,11% 86%);animation:scopeKick 9s linear infinite}
@keyframes scopeKick{from{transform:translateY(-50%) rotate(0deg)}to{transform:translateY(-50%) rotate(360deg)}}
#app header .kickControl{position:absolute;right:6px;bottom:5px;font:700 13px system-ui;min-width:30px;min-height:30px;padding:4px;background:#071428db;border:1px solid #84fae766;color:#84fae7}
#app header .scopeLeather.still{animation-play-state:paused}
@media(max-width:760px){html body header .hero svg.emblem{width:21%;right:0}header .scopeLeather{right:24%;width:19%}#app header .scopeLeather{right:12%;width:32%}}
`
document.head.append(css)
const ball=document.createElement('span')
ball.className='scopeLeather'
ball.setAttribute('aria-hidden','true')
host.append(ball)
if(nfl){
 const btn=document.createElement('button')
 btn.type='button'
 btn.className='kickControl'
 const motion=matchMedia('(prefers-reduced-motion: reduce)')
 function setPaused(paused){
  ball.classList.toggle('still',paused)
  btn.textContent=paused?'▶︎':'Ⅱ'
  btn.setAttribute('aria-label',paused?'Play football animation':'Pause football animation')
 }
 setPaused(motion.matches)
 motion.addEventListener('change',()=>setPaused(motion.matches))
 btn.onclick=()=>setPaused(!ball.classList.contains('still'))
 host.append(btn)
}
})()

;(()=>{
'use strict'
const id=x=>document.getElementById(x),football=!!id('app'),root=football?id('app'):document.body
const anchor=football?id('tabs'):document.querySelector('nav[aria-label="Simulator"]')
if(!anchor||!id('fanControls'))return
const h=x=>String(x??'').replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';')
const clubsList=football?Object.keys(T):T
const tones='E03A3E 007A33 A8ACB0 1D98A3 CE1141 B05472 48A5EF FEC524 ED174C FFC72C CE1141 FFC72C F0546C C498FF 69DAE5 FF537D 73CBA0 78BEF8 D3BC8D FF8833 EF9651 45ADFF F1687E E56020 FD595A B29BFC C4CED4 CE1141 F9A01B F14969'.split(' ')
const tint=k=>football?'#'+T[k].color:'#'+tones[clubsList.indexOf(k)]
const logo=k=>football?badge(k):teamLogo(k)
const reduced=matchMedia('(prefers-reduced-motion: reduce)')
const style=document.createElement('style')
style.textContent=`
#fsDesk,#fsLab,#fsMoves{--ice:#83fae6;--rose:#ff82ad;color:#f5f9ff;font:500 14px/1.45 system-ui;background:linear-gradient(115deg,#112339ed,#091326ec);border:1px solid #40546b;border-radius:16px;box-shadow:0 15px 38px #0003;backdrop-filter:blur(14px);box-sizing:border-box}
#fsDesk,#fsMoves{max-width:1320px;margin:12px auto;padding:14px 18px}
#fsDesk{display:grid;grid-template-columns:1fr 1.55fr 1fr auto;gap:20px;align-items:center;border-left:4px solid var(--club)}
#fsDesk small,#fsLab small,#fsMoves small{display:block;font:800 11px/1.5 system-ui;text-transform:uppercase;color:var(--ice);letter-spacing:.11em}
#fsDesk b{display:block;font-size:17px;line-height:1.45;font-variant-numeric:tabular-nums}
#fsDesk button,#fsLab button,#fsLab select{border:1px solid #49657f;background:#10243c;color:white;border-radius:9px;padding:10px;font:750 14px system-ui;cursor:pointer;min-width:0}
#fsDesk button:hover,#fsLab button:hover,#fsLab button:focus-visible{border-color:var(--ice);box-shadow:0 0 14px #68efde33}
#fsDesk .fsClub{display:flex;align-items:center;text-align:left;gap:8px;border-color:var(--club);background:linear-gradient(115deg,color-mix(in srgb,var(--club) 24%,#0b1727),#081426)}
#fsDesk img,#fsLab .fsTeams img{width:38px;height:38px;object-fit:contain}
#fsDesk .fsCompare{background:var(--ice);color:#041826}
.fsTrack{height:7px;background:#ffffff1c;display:block;border-radius:6px;margin-top:6px;overflow:hidden}
.fsTrack i{display:block;height:100%;background:linear-gradient(90deg,#3e91db,var(--ice));border-radius:6px;transform-origin:left;animation:fsFill .55s ease-out}
.fsTrack.fsOver i{background:linear-gradient(90deg,#ffab66,var(--rose))}
#fsLab{width:min(900px,95vw);max-height:90dvh;overflow:auto;padding:20px;margin:auto}
#fsLab::backdrop{background:#010714cd;backdrop-filter:blur(5px)}
#fsLab h2{font:italic 950 clamp(22px,4vw,36px)/1.1 Arial;margin:8px 0 18px;color:white}
#fsLab .fsClose{float:right;position:sticky;top:0;z-index:1}
#fsLab .fsPair{display:grid;grid-template-columns:1fr 1fr;gap:14px}
#fsLab .fsCard{background:#050f1e99;padding:16px;border-radius:13px;min-width:0;border:1px solid #486076}
#fsLab .fsCard:last-child{--ice:#fd91be}
#fsLab select{width:100%;margin:10px 0}
#fsLab .fsMetric{margin:14px 0}
#fsLab .fsMetric strong{float:right;color:var(--ice);letter-spacing:0}
#fsLab .fsTeams{display:grid;grid-template-columns:repeat(auto-fit,minmax(91px,1fr));gap:8px}
#fsLab .fsTeams button,#teams label{transition:box-shadow .2s,transform .2s}
#fsLab .fsTeams button{display:flex;align-items:center;justify-content:center;gap:4px;border-bottom:3px solid var(--tone)}
#fsLab .fsTeams button:is(:hover,[aria-pressed=true]),#teams label:has(input:checked){box-shadow:inset 0 0 22px color-mix(in srgb,var(--tone) 42%,transparent);border-color:var(--tone)}
#teams label:hover{transform:translateY(-2px)}
#fsMoves:empty{display:none}
#fsMoves .fsRoute{display:grid;grid-template-columns:auto 1fr auto;gap:12px;align-items:center;padding:8px 0;border-bottom:1px solid #ffffff19}
.fsRoute span{animation:fsSend .4s ease-out;overflow-wrap:anywhere;text-align:center}
.fsRoute b:last-child{color:var(--ice)}
#pickAlert:not([hidden]){animation:fsSend .38s ease-out;border:1px solid #85ffe6;box-shadow:0 8px 40px #00ffe538}
#tabs,nav[aria-label=Simulator]{position:sticky;top:0;z-index:18;background:#081627ed;backdrop-filter:blur(16px);border-block:1px solid #56718b73;box-shadow:0 8px 25px #0209155e;padding:8px}
#tabs a.on,nav[aria-label=Simulator] a.on{box-shadow:inset 0 -3px #73ffdc;background:#194557;color:white}
#tabs a:before{content:"";display:inline-block;width:14px;height:14px;margin-right:7px;vertical-align:middle;background:currentColor;mask:var(--icon) center/contain no-repeat}
#app :is(section,article,.franchise),body:has(.hero) :is(.panel,.stat,.scoutFull){border-color:#48637d80;background:linear-gradient(135deg,#11253def,#091424f5);box-shadow:0 10px 28px #0002}
body:has(.hero) header:has(.hero)::after,#app header::after{content:"";position:absolute;inset:0;pointer-events:none;opacity:.14;background:repeating-linear-gradient(90deg,transparent 0 65px,#74ffe9 65px 66px);mask-image:linear-gradient(transparent,#000);animation:fsLines 19s linear infinite}
body:has(.hero) header:has(.hero)::after{background:repeating-radial-gradient(circle at 0 50%,transparent 0 91px,#ffb273 91px 93px);opacity:.12;animation:fsCourt 12s ease-in-out infinite alternate}
@keyframes fsCourt{to{transform:scale(1.13)}}
@keyframes fsLines{to{background-position:66px 0}}
@keyframes fsFill{from{transform:scaleX(0)}}
@keyframes fsSend{from{opacity:0;translate:-16px 0}}
@media(max-width:850px){#fsDesk{grid-template-columns:1fr 1fr;gap:12px;padding:12px}#fsDesk b{font-size:14px}#fsDesk small{font-size:10px}#fsDesk img{width:26px;height:26px}#tabs,nav[aria-label=Simulator]{position:relative;top:auto}#fsLab{padding:12px}#fsLab .fsPair{gap:7px}#fsLab .fsCard{padding:8px;font-size:12px}#fsLab .fsMetric strong{float:none;display:block}#fsLab select{padding:8px 2px;font-size:12px}}
@media(prefers-reduced-motion:reduce){#fsLab *,#fsDesk *,#fsMoves *,#pickAlert,body:has(.hero) header:has(.hero)::after,#app header::after{animation:none!important}}
html.paused header:has(.hero)::after{animation-play-state:paused!important}
`
document.head.append(style)
if(football){
 const icons=['M4 5H20M4 12H20M4 19H20M8 2V8M16 9V15M11 16V22','M4 20V12M12 20V4M20 20V8','M3 6H21V19H3ZM3 10H21M15 15H19','M3 7H21L16 2M21 17H3L8 22']
 icons.forEach((d,i)=>style.sheet.insertRule('#tabs a:nth-child('+(i+1)+'){--icon:url("data:image/svg+xml,'+encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><path d="'+d+'" fill="none" stroke="black" stroke-width="2.5"/></svg>')+'")}'))
}else document.querySelectorAll('#teams input').forEach(box=>box.parentElement.style.setProperty('--tone',tint(box.value)))
anchor.insertAdjacentHTML('afterend','<div id="fsDesk"><button class="fsClub" aria-label="Choose dashboard team"></button><div id="fsCap"></div><div><small id="fsTurn"></small><b id="fsClock"></b></div><button class="fsCompare">Compare prospects</button></div><div id="fsMoves"></div>')
const desk=id('fsDesk'),clubBtn=desk.querySelector('.fsClub')
const lab=document.createElement('dialog')
lab.id='fsLab';lab.setAttribute('aria-labelledby','fsTitle');document.body.append(lab)
const cashFmt=v=>v==null||!Number.isFinite(v)?'—':(v<0?'−':'')+'$'+(Math.abs(v)/1e6).toFixed(1)+'M'
const track=(pct,over=false)=>'<span class="fsTrack '+(over?'fsOver':'')+'"><i style="width:'+Math.max(0,Math.min(100,pct))+'%"></i></span>'
function favorite(){
 try{const k=JSON.parse(localStorage.getItem('scopeFavoriteTeams')||'{}')[football?'NFL':'NBA'];return clubsList.includes(k)?k:null}catch{return null}
}
let selected=favorite(),key='',since=0,pausedAt=0,capKey='',routeKey='',audio
window.addEventListener('scopeFavorite',()=>{selected=favorite();capKey='';finance()})
const chosenClub=()=>selected||(football?mine:s.control[0]||'SAS')
function finance(){
 const k=chosenClub()
 if(!clubsList.includes(k))return
 const cap=football?0:Number(id('cap').value)*1000000
 const amount=football?space[k]:teamTotal(k)
 const sig=[k,cap,amount,football?Object.values(space).join():s.control.join()].join('|')
 if(sig===capKey)return
 capKey=sig
 desk.style.setProperty('--club',tint(k))
 const shade=tint(k)
 if(/^#[0-9a-f]{6}$/i.test(shade)){
 const rgb=shade.slice(1).match(/../g).map(x=>parseInt(x,16))
 root.style.setProperty('--glow',rgb.join(','))
 root.style.setProperty('--accent','rgb('+rgb.map(x=>Math.round(x*.48+132)).join(',')+')')
 root.style.setProperty('--franchise',shade)
 }
 clubBtn.title=(football?T[k].name:clubs[k][0])+' · Change dashboard team and colors';clubBtn.innerHTML=logo(k)+'<span><small>Team view</small>'+h(k)+' ▾</span>'
 const scale=football?Math.max(1,...Object.values(space).filter(Number.isFinite).map(Math.abs)):cap
 const title=football?'2027 projected room':cashFmt(cap)+' salary cap'
 const detail=football?'League scale ±'+cashFmt(scale):cashFmt(Math.abs(cap-amount))+(amount>cap?' over':' left')
 id('fsCap').innerHTML='<small>'+title+'</small><b>'+cashFmt(amount)+'</b>'+track(scale>0?Math.abs(amount)/scale*100:0,football?amount<0:amount>cap)+'<span>'+detail+'</span>'
}
function clock(){
 const n=football?historyP.length:s.picks.filter(p=>p.player).length
 const k=football?(n<limit?owners[n]:null):current()?.owner
 const token=n+'-'+k
 if(token!==key){key=token;since=Date.now();pausedAt=0;id('fsTurn').textContent=k?k+' · Pick '+(n+1):'Draft complete'}
 const seconds=Math.floor(((pausedAt||Date.now())-since)/1000)
 id('fsClock').textContent=k?String(Math.floor(seconds/60)).padStart(2,'0')+':'+String(seconds%60).padStart(2,'0')+' elapsed':n+' picks'
}
const moveStrip=id('fsMoves')
function routesView(){
 const el=moveStrip
 const target=football?id('review'):id('tradeAssets')
 if(target&&target.previousElementSibling!==el)target.before(el)
 let moves=[]
 if(football&&page()==='trade')moves=[...chosen].map(asset).map(m=>[m.k,m.name,m.to])
 if(!football&&routes.size)moves=seats.flatMap(t=>list(t).filter(p=>routes.has(p.id)).map(p=>[t,p.name||('Pick '+(p.n||p.id)),routes.get(p.id)]))
 const token=JSON.stringify(moves)
 if(token===routeKey)return
 routeKey=token
 el.innerHTML=moves.length?'<small>Proposed moves</small>'+moves.map(([a,b,c])=>'<div class="fsRoute"><b>'+h(a)+'</b><span>'+h(b)+'</span><b>→ '+h(c)+'</b></div>').join(''):''
}
function refresh(){
 if(document.hidden||root.hidden)return
 finance();clock();routesView()
}
function openLab(title,content){
 if(football){if(timer){stop();render()}}else pauseDraft()
 lab.innerHTML='<button class="fsClose" aria-label="Close panel">Close</button><small>'+(football?'NFL':'NBA')+' / Our GM</small><h2 id="fsTitle">'+title+'</h2>'+content
 lab.querySelector('button').onclick=()=>lab.close()
 lab.showModal()
}
clubBtn.onclick=()=>{
 openLab('Team finances','<p>Choose a team to view its cap figures. Your draft controls stay the same.</p><div class="fsTeams">'+clubsList.map(k=>'<button data-team="'+k+'" aria-pressed="'+(k===chosenClub())+'" style="--tone:'+tint(k)+'">'+logo(k)+h(k)+'</button>').join('')+'</div><button id="fsFollow">Follow my draft team</button>')
 lab.querySelectorAll('[data-team]').forEach(b=>b.onclick=()=>{selected=b.dataset.team;finance();lab.close()})
 id('fsFollow').onclick=()=>{selected=null;finance();lab.close()}
}
function compare(){
 const players=football?B.map(b=>b[0]):s.players
 const options=players.map((x,i)=>'<option value="'+i+'">'+h(x)+'</option>').join('')
 const card=i=>'<div class="fsCard"><small>Prospect '+(i+1)+'</small><select aria-label="Prospect '+(i+1)+'">'+options+'</select><div class="fsRatings"></div></div>'
 openLab('Compare prospects','<p>Longer bars indicate a higher ranking. Each source uses the same scale within this board.</p><div class="fsPair">'+card(0)+card(1)+'</div>')
 lab.querySelectorAll('select').forEach((sel,i)=>{
  sel.selectedIndex=Math.min(i,players.length-1)
  sel.onchange=()=>{
   const j=+sel.value,name=players[j],row=football?B[j]:rankIndex.get(name),bio=football?null:scoutFor(name)
   const ranks=football?row.slice(4,6):row?.ranks||[]
   const labels=football?['Tankathon','CBS Sports']:boardSources.map(r=>r[0])
   const scale=football?Math.max(B.length,...B.flatMap(r=>r.slice(4,6)).filter(Number.isFinite)):60
   const profile=football?[row[1],row[2],row[3]].filter(Boolean).join(' · '):bio?.[1]||''
   const details=football?row[6].join(' · '):bio?'NBA comparison · '+bio[7]:''
   sel.nextElementSibling.innerHTML='<b>'+h(name)+'</b><p>'+h(profile)+'</p><small>Board #'+(j+1)+'</small>'+labels.map((label,n)=>{
    const r=Number(ranks[n]),valid=r>0&&r<=scale
    return '<div class="fsMetric"><strong>'+(valid?'#'+r:!football&&r===61?'Outside 60':'—')+'</strong>'+h(label)+track(valid?100*(scale-r+1)/scale:0)+'</div>'
   }).join('')+'<p>'+h(details)+'</p>'
  }
  sel.onchange()
 })
}
desk.querySelector('.fsCompare').onclick=compare
const sound=id('soundMode')
let lastCheer=0
sound?.addEventListener('click',()=>{
 if(sound.getAttribute('aria-pressed')!=='true'){audio?.suspend();return}
 if(!window.AudioContext)return
 audio??=new AudioContext()
 audio.resume().catch(()=>{})
})
function cheer(){
 if(!audio||audio.state!=='running'||sound.getAttribute('aria-pressed')!=='true'||Date.now()-lastCheer<1500)return
 lastCheer=Date.now()
 const t=audio.currentTime,noise=audio.createBufferSource(),filter=audio.createBiquadFilter(),gain=audio.createGain()
 noise.buffer=audio.createBuffer(1,audio.sampleRate*1.5,audio.sampleRate)
 const samples=noise.buffer.getChannelData(0)
 for(let i=0;i<samples.length;i++)samples[i]=Math.random()*2-1
 filter.type='bandpass';filter.frequency.value=680;filter.frequency.linearRampToValueAtTime(1100,t+.45);filter.Q.value=.65
 gain.gain.setValueAtTime(0,t);gain.gain.linearRampToValueAtTime(.14,t+.24);gain.gain.exponentialRampToValueAtTime(.001,t+1.45)
 noise.connect(filter).connect(gain).connect(audio.destination);noise.start()
}
const alert=id('pickAlert')
if(alert)new MutationObserver(()=>{if(!alert.hidden&&!document.hidden&&!root.hidden)cheer()}).observe(alert,{childList:true})
function visibility(){
 if(root.hidden||document.hidden){if(!pausedAt)pausedAt=Date.now()}
 else{if(pausedAt)since+=Date.now()-pausedAt;pausedAt=0;refresh()}
}
document.addEventListener('visibilitychange',visibility)
window.addEventListener('hashchange',visibility)
document.addEventListener('change',()=>requestAnimationFrame(refresh))
setInterval(refresh,1000)
visibility()
})()

;(()=>{
 const btn=document.getElementById('fanControls')
 if(!btn)return
 const src=document.currentScript.src
 const sportBar=document.getElementById('sportSwitch')
 const isNFL=!!document.getElementById('app')
 if(sportBar){
 const link=document.createElement('a')
 link.id='ourGMLink'
 link.href=isNFL?'./football.html?fantasy=1#draft':'./?sport=basketball&fantasy=1'
 link.textContent='Our GM · Fantasy '+(isNFL?'Football':'Basketball')+' →'
 link.style.cssText='display:flex;justify-content:center;align-items:center;min-height:48px;margin:0 auto 12px;width:calc(100% - 20px);max-width:1160px;border-radius:12px;background:linear-gradient(110deg,#89ffe2,#8ccaff);color:#051327;font:italic 950 clamp(16px,1.7vw,22px)/1.2 system-ui;text-transform:uppercase;text-decoration:none;box-shadow:0 6px 22px #0004'
 link.addEventListener('click',event=>{
 const button=document.getElementById('fantasyOpen')
 if(button&&!event.metaKey&&!event.ctrlKey&&!event.shiftKey){event.preventDefault();button.click()}
 })
 sportBar.after(link)
 }
 function load(name){
  return new Promise((resolve,reject)=>{
   const script=document.createElement('script')
   script.src=new URL(name+'?release=arena260',src).href
   script.onload=resolve;script.onerror=reject;document.head.append(script)
  })
 }
 let loading=false
 async function enter(){
  if(loading||document.getElementById('fantasyOpen')||document.getElementById('app')?.hidden)return
  loading=true
  try{await load('fantasy-feed.js')}catch{}
  try{await load('fantasy.js')}catch{
   loading=false
   const retry=document.createElement('button')
   retry.textContent='Reload fantasy leagues'
   retry.onclick=()=>{retry.remove();enter()}
   btn.prepend(retry)
  }
 }
 enter()
 window.addEventListener('hashchange',enter)
})()

;(()=>{
 const $=id=>document.getElementById(id),nfl=!!$('app'),wrap=$('sportSwitch'),hero=document.querySelector(nfl?'#app header':'header .hero')
 if(!wrap||!hero)return
 const ball=hero.querySelector('.scopeLeather'),host=nfl?$('app'):document.body
 host.classList.add('fsStudio',nfl?'fsGridiron':'fsHoops')
 const sheet=document.createElement('style')
 sheet.textContent=`
.fsStudio{--accent:#ff9d60;--glow:255,114,53;--blue:#79f5df;--night:#08101d;--ink2:#c5d6ec}
.fsGridiron{--accent:#64f6dc;--glow:24,210,235;--blue:#86caff}
body:has(.fsStudio:not([hidden])),body.fsHoops{background:radial-gradient(ellipse at 70% 0,#122139 0,transparent 820px),#060c16;color:#eff5ff}
.fsStudio *{scroll-margin-top:72px}
.fsStudio .fsRail{display:grid;align-items:center;grid-template-columns:auto minmax(0,1fr) auto;gap:14px;max-width:1360px;padding:12px 14px;margin:auto;box-sizing:border-box}
.fsStudio #scopeBack,.fsStudio #ourGMLink{display:flex;align-items:center;justify-content:center;font:850 15px/1.2 system-ui;text-decoration:none;min-height:52px;padding:0 20px;box-sizing:border-box;border-radius:12px;margin:0;transition:filter .2s,transform .2s}
.fsStudio #scopeBack{background:#101e30;color:#eff7ff;border:1px solid #35485d}
.fsStudio #ourGMLink{background:linear-gradient(115deg,var(--accent),#fcdd9e);color:#081426;box-shadow:0 0 24px rgba(var(--glow),.13);gap:12px}
.fsGridiron #ourGMLink{background:linear-gradient(115deg,var(--accent),#83cbff)}
.fsStudio #ourGMLink:hover,.fsStudio #scopeBack:hover{transform:translateY(-2px);filter:brightness(1.17)}
html body .fsRail #sportSwitch{width:100%;max-width:none;padding:0!important;gap:10px}
html body .fsRail #sportSwitch a{height:52px;font:bold italic clamp(16px,1.6vw,23px)/1 system-ui;letter-spacing:-.03em;background-size:cover,45% auto;box-shadow:none;border:1px solid #364961;color:#d5ddeb;filter:saturate(.65)}
html body .fsRail #sportSwitch a[aria-current]{color:var(--accent);border-color:var(--accent);filter:none;box-shadow:inset 4px 0 var(--accent)}
.fsStudio .fsMark{height:20px;width:20px;flex:none}
body.fsHoops header:has(.hero),body #app.fsGridiron header{isolation:isolate;max-width:1332px;margin:auto;overflow:hidden;border:1px solid #32475f;border-radius:20px;background:linear-gradient(95deg,#0a1221 0%,#0c192c 46%,transparent 77%),radial-gradient(circle at 79% 51%,rgba(var(--glow),.36),transparent 35%),linear-gradient(125deg,#111c30,#071220);box-shadow:0 12px 34px #0003;box-sizing:border-box}
body.fsHoops header:has(.hero):after,body #app.fsGridiron header:after{inset:0;z-index:-1;opacity:.8;animation:none;background-image:linear-gradient(#aecfff14 1px,transparent 1px),linear-gradient(90deg,#aecfff14 1px,transparent 1px);background-size:36px 36px;mask-image:linear-gradient(90deg,transparent 18%,black 100%)}
body #app.fsGridiron header,body.fsHoops header .hero{display:flex;align-items:center;padding:24px 4%;min-height:clamp(255px,22vw,314px);height:auto;aspect-ratio:auto;box-sizing:border-box;gap:24px}
body #app.fsGridiron header{justify-content:flex-start}
body #app.fsGridiron header #logo{width:clamp(74px,9vw,120px);position:static;border:1px solid #7de1e644;box-shadow:0 8px 22px #0007}
body #app.fsGridiron header>div{max-width:51%;padding:0}
body #app.fsGridiron header h1,body.fsHoops header .hero .brand{font:1000 italic clamp(38px,5.4vw,78px)/.99 system-ui;letter-spacing:-.065em;white-space:nowrap;color:#fff;text-shadow:0 5px 22px #02091355;margin:11px 0;background:none;-webkit-text-fill-color:currentColor}
body #app.fsGridiron header h1{font-size:clamp(34px,4.2vw,57px);margin:7px 0}
body.fsHoops header .hero .brand span,body #app.fsGridiron header h1 span{color:var(--accent);background:none;-webkit-text-fill-color:currentColor}
body.fsHoops header .hero .eyebrow,body #app.fsGridiron header small{font:800 12px/1.3 ui-monospace,monospace;letter-spacing:.13em;color:var(--accent)}
body.fsHoops header .hero h1,body #app.fsGridiron header p{font:550 clamp(13px,1.35vw,18px)/1.45 system-ui;color:var(--ink2);margin:6px 0 14px;letter-spacing:0}
body.fsHoops header .hero button{border:1px solid #4b617d;background:#18293e;color:#f6fbff;padding:9px 14px;min-height:38px;border-radius:9px;box-shadow:none}
body.fsHoops header .hero #installApp{background:var(--accent);color:#101928;border-color:transparent}
.fsStudio .fsRing{position:absolute;top:50%;left:79%;transform:translate(-50%,-50%);width:clamp(300px,31vw,435px);aspect-ratio:1;border-radius:50%;border:1px solid rgba(var(--glow),.4);box-shadow:0 0 0 34px #d6f4ff06,0 0 0 35px #bbd9ff15,0 0 0 80px #ffffff03;pointer-events:none;z-index:-1}
.fsRing:before,.fsRing:after{content:"";position:absolute;inset:5%;border-radius:inherit;background:repeating-conic-gradient(from 3deg,var(--accent) 0 .45deg,transparent .45deg 5deg);mask-image:radial-gradient(closest-side,transparent 94%,black 95%);opacity:.6}
.fsRing:after{inset:10%;background:conic-gradient(transparent 12%,var(--accent) 12% 27%,transparent 27% 61%,var(--accent) 61% 77%,transparent 77%);mask-image:radial-gradient(closest-side,transparent 98%,black 99%)}
body.fsHoops header .hero .scopeLeather,body #app.fsGridiron header .scopeLeather{width:clamp(188px,17vw,243px);right:auto;left:79%;translate:-50% 0;z-index:1;isolation:isolate;animation:fsStampSpin 12s linear infinite;container-type:inline-size}
body #app.fsGridiron header .scopeLeather{width:clamp(229px,21vw,300px)}
@keyframes fsStampSpin{0%,14%{transform:translateY(-50%) rotate(0)}86%,100%{transform:translateY(-50%) rotate(360deg)}}
html.paused body.fsHoops header .hero .scopeLeather,body #app.fsGridiron header .scopeLeather.still{animation-play-state:paused}
.fsStudio .fsStamp{position:absolute;top:50%;left:50%;transform:translate(-50%,-50%) skew(-8deg);display:flex;flex-direction:column;align-items:center;justify-content:center;width:72%;height:31%;background:linear-gradient(140deg,#382116,#140e0e 60%,#311f15);border:1px solid #f2c68c;border-radius:48% / 20%;box-shadow:0 1px 2px #110800ba,inset 0 0 0 2px #1a0a01;font:1000 italic 11.2cqw/.98 Arial,system-ui;letter-spacing:-.055em;color:#ffe6c1;text-shadow:0 2px 0 #110900}
.fsStudio .fsStamp b{font:900 5cqw/1.2 system-ui;letter-spacing:.24em;margin-left:.2em}
.fsGridiron .fsStamp{left:56.3%;top:51.2%;transform:translate(-50%,-50%) rotate(-36deg) skew(-5deg);width:48%;height:25%;font-size:7.65cqw;border-radius:30% / 16%;background:linear-gradient(150deg,#482213,#2c120b);color:#f9deab}
.fsGridiron .fsStamp b{font-size:3.3cqw}
.fsStudio .fsAction{display:flex;align-items:center;gap:12px;margin:12px auto;max-width:1332px}
.fsStudio .fsAction a{display:flex;align-items:center;gap:12px;flex:1;min-width:0;background:linear-gradient(110deg,rgba(var(--glow),.1),#0c1727 52%);border:1px solid #2c4157;color:#edf6ff;text-decoration:none;font:800 16px/1.25 system-ui;padding:14px;border-radius:13px;transition:border-color .18s,background .18s}
.fsStudio .fsAction a:after{content:"↗︎";margin-left:auto;color:var(--accent)}
.fsStudio .fsAction a:hover{border-color:var(--accent);background:#1a2b42}
.fsStudio .fsAction svg{color:var(--accent);width:25px;height:25px}
.fsStudio .fsAction small{display:block;color:#a7bdd3;font:500 12px/1.5 system-ui;letter-spacing:0;text-transform:none}
.fsStudio #fsDesk{border:1px solid #334d67;border-left:4px solid var(--club);border-radius:14px;background:linear-gradient(105deg,color-mix(in srgb,var(--club) 16%,#0e1a2b),#0a1525 40%);max-width:1332px;box-sizing:border-box}
.fsStudio #fsDesk small,.fsStudio #gmTicker strong{color:var(--accent)}
.fsStudio #fsDesk .fsCompare{color:#061225;background:var(--accent)}
.fsStudio #fanControls{max-width:1332px;display:flex;gap:6px;padding:6px 0;margin:auto;justify-content:flex-start}
.fsStudio #fanControls :is(button,a){border-radius:8px;font-weight:680;min-height:36px}
.fsStudio #fanControls #fantasyOpen{display:none}
#app.fsGridiron #tabs{display:none}
#app.fsGridiron .fsAction{position:sticky;top:0;z-index:18;background:#07101ef5;backdrop-filter:blur(15px);padding:6px 0;border-radius:12px}
#app.fsGridiron .fsAction a[aria-current]{border-color:var(--accent);color:#fff;background:linear-gradient(100deg,#124b4a,#0b2633);box-shadow:inset 0 -2px var(--accent)}
#app.fsGridiron .fsAction a[aria-current] small{color:#c7eee7}
.fsStudio #fanControls button:hover,.fsStudio #fanControls a:hover{border-color:var(--accent)}
.fsStudio .fsAction a:focus-visible{outline:3px solid var(--accent);outline-offset:2px}

.fsStudio #gmTicker{max-width:1332px;box-sizing:border-box;margin:8px auto 14px}
.fsStudio :is(#tabs,nav[aria-label=Simulator]){border-radius:9px;max-width:1332px;margin:auto}
.fsStudio #tabs a.on{background:rgba(var(--glow),.13);box-shadow:inset 0 -2px var(--accent);color:var(--accent)}
.fsStudio :is(#mock,#draft,#desk,#bigBoard,#panel>section,#panel>article){border-radius:16px;border-color:#31485e;box-shadow:0 10px 30px #0002}
.fsStudio :is(#fanControls,.fsRail,.fsAction,#tabs) :focus-visible{outline:3px solid var(--accent);outline-offset:3px}
@media(max-width:900px){
.fsStudio .fsRail{grid-template-columns:auto minmax(0,1fr);gap:8px;padding:8px 0}
.fsStudio #ourGMLink{grid-column:1/-1;min-height:40px}
.fsStudio #scopeBack{padding:0 11px;min-height:46px;font-size:14px}
html body .fsRail #sportSwitch a{height:46px;font-size:clamp(12px,3vw,18px);padding:0 6px}
html body .fsRail #sportSwitch{gap:6px}
body #app.fsGridiron header #logo{display:none}
body #app.fsGridiron header,body.fsHoops header .hero{min-height:196px;gap:0;padding:16px 3%}
body.fsHoops header .hero .brand{font-size:6.4vw}
body #app.fsGridiron header h1{font-size:5.5vw}
body.fsHoops header .hero .scopeLeather{width:min(29vw,158px);left:80%}
body #app.fsGridiron header .scopeLeather{width:min(34vw,187px);left:79%}
.fsStudio .fsRing{width:min(40vw,222px)}
.fsStudio .fsAction{gap:6px;margin:8px 0}
.fsStudio .fsAction a{font-size:14px;padding:12px 7px;justify-content:center;gap:6px}
.fsStudio .fsAction a:after,.fsStudio .fsAction small{display:none}
.fsStudio .fsAction svg{width:19px;height:19px}
.fsStudio #fanControls{display:flex;flex-wrap:nowrap;overflow:auto;scrollbar-width:thin}
.fsStudio #fanControls :is(button,a){flex:none;white-space:nowrap}
}
@media(max-width:540px){
.fsStudio .fsRail{padding:7px 4px}
body #app.fsGridiron header,body.fsHoops header .hero{min-height:166px;padding:12px 3%}
body.fsHoops header .hero .eyebrow,body #app.fsGridiron header small{font-size:2.25vw}
body.fsHoops header .hero h1{font-size:2.8vw;margin:4px 0 8px}
body.fsHoops header .hero button{font-size:11px;padding:7px 8px;min-height:34px}
body #app.fsGridiron header h1{font-size:7vw}
.fsStudio .fsAction a{font-size:12px;text-align:center;flex-direction:column;gap:4px;padding:8px 0}
.fsStudio .fsAction svg{width:18px;height:18px}
}
@media(prefers-reduced-motion:reduce){body.fsHoops header .hero .scopeLeather,body #app.fsGridiron header .scopeLeather{animation:none!important}}
`
 document.head.append(sheet)
 const rail=document.createElement('div')
 rail.className='fsRail'
 wrap.before(rail)
 const home=$('scopeBack'),fantasy=$('ourGMLink')
 const icon=path=>'<svg class="fsMark" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" stroke-linecap="round"><path d="'+path+'"/></svg>'
 if(home)rail.append(home)
 rail.append(wrap)
 if($('gmTicker'))rail.after($('gmTicker'))
 if(fantasy){fantasy.removeAttribute('style');fantasy.insertAdjacentHTML('afterbegin',icon('M6 3h12v6a6 6 0 0 1-12 0zM6 5H2v2q0 5 5 5M18 5h4v2q0 5-5 5M12 15v6M7 21h10'));rail.append(fantasy)}
 if(nfl)hero.querySelector('h1').innerHTML='Football<br><span>Draft Room</span>'
 hero.insertAdjacentHTML('beforeend','<span aria-hidden="true" class="fsRing"></span>')
 if(ball)ball.innerHTML='<span class="fsStamp"><b>THE</b>ROTATION</span>'
 const shortcuts=document.createElement('div')
 shortcuts.className='fsAction'
 const choices=[
 [nfl?'#draft':'#mock','Draft','Run the simulator','M4 4h16v17H4zM8 2v4m8-4v4M8 11h8m-8 5h5'],
 [nfl?'#board':'#bigBoard','Big board','Scout prospects','M4 20V9h4v11zM10 20V3h4v17zM16 20V6h4v14z'],
 [nfl?'#trade':'#desk','Trades','Build a deal','M3 7h17l-4-4m5 14H4l4 4'],
 [nfl?'#clubs':'#contracts','Salaries','Check cap space','M3 5h17v15H3zM3 9h18v7h-7V9m3 3h1']
 ]
 shortcuts.innerHTML=choices.map(([href,name,desc,path])=>'<a href="'+href+'">'+icon(path)+'<span>'+name+'<small>'+desc+'</small></span></a>').join('')
 ;(nfl?hero:hero.parentElement).after(shortcuts)
 if(nfl){
 const highlight=()=>shortcuts.querySelectorAll('a').forEach(a=>{if(a.hash===(location.hash||'#draft'))a.setAttribute('aria-current','page');else a.removeAttribute('aria-current')})
 highlight();window.addEventListener('hashchange',highlight)
 shortcuts.querySelectorAll('a').forEach(a=>a.addEventListener('click',()=>requestAnimationFrame(()=>shortcuts.scrollIntoView({block:'start'}))))
 }
 else shortcuts.querySelectorAll('a').forEach(a=>a.addEventListener('click',()=>{const el=$(a.hash.slice(1));if(el?.tagName==='DETAILS')el.open=true}))
})()
;(()=>{
 const by=id=>document.getElementById(id)
 const nfl=!!by('app'),home=by('home'),league=nfl?'NFL':'NBA'
 const safe=t=>String(t??'').replace(/[&<>"']/g,k=>'&#'+k.charCodeAt(0)+';')
 const paths={NBA:'./?sport=basketball',NFL:'./football.html?view=football'}
 const dest=(sport,fantasy=false)=>paths[sport]+(fantasy?'&fantasy=1':'')+(sport==='NFL'?'#draft':'')
 const nba={"ATL": ["Atlanta Hawks", "#E03A3E"], "BOS": ["Boston Celtics", "#007A33"], "BKN": ["Brooklyn Nets", "#A8ACB0"], "CHA": ["Charlotte Hornets", "#1D98A3"], "CHI": ["Chicago Bulls", "#CE1141"], "CLE": ["Cleveland Cavaliers", "#B05472"], "DAL": ["Dallas Mavericks", "#48A5EF"], "DEN": ["Denver Nuggets", "#FEC524"], "DET": ["Detroit Pistons", "#ED174C"], "GSW": ["Golden State Warriors", "#FFC72C"], "HOU": ["Houston Rockets", "#CE1141"], "IND": ["Indiana Pacers", "#FFC72C"], "LAC": ["LA Clippers", "#F0546C"], "LAL": ["Los Angeles Lakers", "#C498FF"], "MEM": ["Memphis Grizzlies", "#69DAE5"], "MIA": ["Miami Heat", "#FF537D"], "MIL": ["Milwaukee Bucks", "#73CBA0"], "MIN": ["Minnesota Timberwolves", "#78BEF8"], "NOP": ["New Orleans Pelicans", "#D3BC8D"], "NYK": ["New York Knicks", "#FF8833"], "OKC": ["Oklahoma City Thunder", "#EF9651"], "ORL": ["Orlando Magic", "#45ADFF"], "PHI": ["Philadelphia 76ers", "#F1687E"], "PHX": ["Phoenix Suns", "#E56020"], "POR": ["Portland Trail Blazers", "#FD595A"], "SAC": ["Sacramento Kings", "#B29BFC"], "SAS": ["San Antonio Spurs", "#C4CED4"], "TOR": ["Toronto Raptors", "#CE1141"], "UTA": ["Utah Jazz", "#F9A01B"], "WAS": ["Washington Wizards", "#F14969"]}
 const football={"ARI": ["Arizona Cardinals", "#a40227"], "ATL": ["Atlanta Falcons", "#a71930"], "BAL": ["Baltimore Ravens", "#29126f"], "BUF": ["Buffalo Bills", "#00338d"], "CAR": ["Carolina Panthers", "#0085ca"], "CHI": ["Chicago Bears", "#0b1c3a"], "CIN": ["Cincinnati Bengals", "#fb4f14"], "CLE": ["Cleveland Browns", "#472a08"], "DAL": ["Dallas Cowboys", "#002a5c"], "DEN": ["Denver Broncos", "#0a2343"], "DET": ["Detroit Lions", "#0076b6"], "GB": ["Green Bay Packers", "#204e32"], "HOU": ["Houston Texans", "#021018"], "IND": ["Indianapolis Colts", "#003b75"], "JAX": ["Jacksonville Jaguars", "#007487"], "KC": ["Kansas City Chiefs", "#e31837"], "LV": ["Las Vegas Raiders", "#000000"], "LAC": ["Los Angeles Chargers", "#0080c6"], "LAR": ["Los Angeles Rams", "#003594"], "MIA": ["Miami Dolphins", "#008e97"], "MIN": ["Minnesota Vikings", "#4f2683"], "NE": ["New England Patriots", "#002a5c"], "NO": ["New Orleans Saints", "#d3bc8d"], "NYG": ["New York Giants", "#003c7f"], "NYJ": ["New York Jets", "#115740"], "PHI": ["Philadelphia Eagles", "#06424d"], "PIT": ["Pittsburgh Steelers", "#000000"], "SF": ["San Francisco 49ers", "#aa0000"], "SEA": ["Seattle Seahawks", "#002a5c"], "TB": ["Tampa Bay Buccaneers", "#bd1c36"], "TEN": ["Tennessee Titans", "#4495d2"], "WSH": ["Washington Commanders", "#5a1414"]}
 const clubsIndex={NBA:nba,NFL:football}
 const keys=['NBA','NFL']
 const prefs=()=>{try{return JSON.parse(localStorage.getItem('scopeFavoriteTeams')||'{}')||{}}catch{return {}}}
 const panel=document.createElement('dialog')
 panel.id='myGMHome';panel.setAttribute('aria-labelledby','myGMtitle');document.body.append(panel)
 const style=document.createElement('style')
 style.textContent=`
.fsStudio .fsRail #ourGMLink{background:linear-gradient(112deg,var(--accent),#e9f0ff)}
.fsStudio .fsAction a{border-bottom:2px solid var(--franchise)}
.fsStudio .fsRing{box-shadow:0 0 0 26px rgba(var(--glow),.09),0 0 0 27px rgba(var(--glow),.35),0 0 0 60px rgba(var(--glow),.055)}
#myGMHome{background:radial-gradient(ellipse at top right,#183452,transparent 48%),#071322;color:#f1f6ff;max-height:92dvh;width:min(920px,96vw);max-width:96vw;border-radius:19px;border:1px solid #41627c;box-shadow:0 18px 88px #000a;margin:auto;overflow:auto;box-sizing:border-box;font:15px/1.45 system-ui;text-align:left;padding:clamp(14px,3vw,30px)}
#myGMHome::backdrop{background:#020814de;backdrop-filter:blur(6px)}
#myGMHome h2{margin:4px 0 10px;font:italic 950 clamp(32px,5vw,52px)/1.1 system-ui;letter-spacing:-.045em;color:white}
#myGMHome h3{color:#f8fbff;margin:20px 0 10px;font:800 19px/1.25 system-ui}
#myGMHome .gmPair{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px}
#myGMHome .gmPick,#myGMHome .gmEntry{padding:16px;background:linear-gradient(120deg,color-mix(in srgb,var(--tone) 27%,#0b1726),#0b1726);border:1px solid #44607d;border-top:3px solid var(--tone);border-radius:14px;overflow-wrap:anywhere}
#myGMHome :is(button,select,a),#home #myGMdoor,#home #myGMnav,.fsStudio #myGMtools{display:inline-flex;align-items:center;justify-content:center;gap:8px;padding:10px 14px;background:#12263d;color:#e8f6ff;border:1px solid #47617b;border-radius:10px;font:750 14px/1.3 system-ui;cursor:pointer;text-decoration:none;max-width:100%;min-width:0;box-sizing:border-box}
#myGMHome button:hover,#myGMHome a:hover,#home #myGMdoor:hover,.fsStudio #myGMtools:hover{border-color:#82ffe8;background:#193956}
#home #myGMnav{background:none;border:none;color:#87ffee;padding:0;font-weight:850}
#home #myGMdoor{min-height:44px;color:#c7fff3;border-color:#81eed7}
.fsStudio #myGMtools{border-color:var(--accent);color:var(--accent);white-space:nowrap}
#myGMHome .gmKicker{font:800 11px/1.4 ui-monospace,monospace;color:#8afae1;text-transform:uppercase;letter-spacing:.12em}
#myGMHome .gmPick select{display:block;margin:10px 0;width:100%;background:#071525}
#myGMHome .gmRow{display:flex;gap:8px;align-items:center;flex-wrap:wrap;justify-content:space-between}
#myGMHome .gmRow b{font-size:17px}
#myGMHome .gmTag{font:800 12px/1.2 system-ui;text-transform:uppercase;color:#ffcb91}
#myGMHome .gmEvent{border-top:1px solid #2a405a;padding:10px 0;overflow-wrap:anywhere}
#myGMHome .gmEvent time,#myGMHome p{color:#b7c8dd;font:500 14px/1.5 system-ui;margin:6px 0 12px}
#myGMHome .gmEvent time{font-size:12px;margin:0}
#myGMHome .gmEntry strong{display:block;font-size:21px;letter-spacing:-.02em}
#myGMHome #gmWake{color:#071424;background:#8ef9e0}
#myGMHome #gmSync{color:#acc4d8;font-size:12px}
#myGMHome .gmEvent strong{display:block;margin:3px 0}
#myGMHome :focus-visible{outline:3px solid #ffba6f;outline-offset:2px}
#home .scopeFantasy:has(#myGMdoor) div{flex-basis:245px}
@media(max-width:740px){#myGMHome .gmPair{grid-template-columns:1fr}#home .scopeFantasy:has(#myGMdoor) div,#home #myGMdoor{flex-basis:100%}#myGMHome .gmPick{padding:12px}#myGMHome .gmPick select{font-size:16px}#myGMHome h3{font-size:17px}}
`
 document.head.append(style)
 let data=[],token=0,access='',last='',pending=false
 const color=x=>/^#[a-f0-9]{6}$/i.test(x)?x:'#82efda'
 function open(){
 if(panel.open)return
 if(nfl&&!home?.hidden){}else if(nfl&&typeof stop==='function'&&typeof timer!=='undefined'&&timer){stop();render()}else if(!nfl&&typeof pauseDraft==='function')pauseDraft()
 const pref=prefs()
 panel.innerHTML='<div class=gmRow><span class=gmKicker>The Full Scope / Manager home</span><button id=gmExit>Close</button></div><h2 id=myGMtitle>MY GM</h2><p>Choose a favorite for each sport on this device. The colors and dashboard follow your selection without changing your draft.</p><div class=gmPair>'+keys.map(s=>{
 const club=clubsIndex[s][pref[s]]
 return '<div class=gmPick id="tile'+s+'" style="--tone:'+color(club?.[1]||(s==='NBA'?'#ff9d60':'#64f6dc'))+'"><label><span class=gmKicker>'+s+' / '+(s==='NBA'?'Basketball':'Football')+'</span><select id="pref'+s+'"><option value="">Follow simulator team</option>'+Object.entries(clubsIndex[s]).sort((a,b)=>a[1][0].localeCompare(b[1][0])).map(([k,[name]])=>'<option value="'+k+'" '+(pref[s]===k?'selected':'')+'>'+safe(name)+'</option>').join('')+'</select></label><div class=gmRow><a href="'+dest(s)+'">Draft room ↗</a><a href="'+dest(s,true)+'">Fantasy ↗</a></div></div>'}).join('')+'</div><div class=gmRow><h3>My leagues</h3><button id=gmWake>Refresh</button></div><div id=gmSync role=status>Checking membership…</div><div id=myRooms></div><div class=gmRow><h3>League activity</h3><select id=gmWhich aria-label="Activity filter"><option>All sports</option><option>NBA</option><option>NFL</option></select></div><div id=myStream></div>'
 panel.showModal();panel.scrollTop=0;by('gmExit').onclick=()=>panel.close()
 keys.forEach(s=>{
 const sel=by('pref'+s)
 sel.onchange=()=>{
 const next=prefs();next[s]=sel.value
 try{localStorage.setItem('scopeFavoriteTeams',JSON.stringify(next))}catch{by('gmSync').textContent='Allow browser storage to save favorites.';return}
 by('tile'+s).style.setProperty('--tone',clubsIndex[s][sel.value]?.[1]||(s==='NBA'?'#ff9d60':'#64f6dc'))
 window.dispatchEvent(new Event('scopeFavorite'))
 }
 })
 by('gmWhich').onchange=stream
 by('gmWake').onclick=()=>sync(true)
 last='';data=[];access=localStorage.getItem('scopeManager');sync(true)
 }
 function stream(){
 const filter=by('gmWhich').value
 const list=data.filter(x=>filter==='All sports'||filter===x.sport).flatMap(x=>(x.activity||[]).map(v=>({...v,title:x.title,sport:x.sport}))).sort((a,b)=>Date.parse(b.at)-Date.parse(a.at)).slice(0,24)
 by('myStream').innerHTML=list.map(v=>'<div class=gmEvent><div class=gmRow><span class=gmKicker>'+safe(v.sport+' · '+v.kind)+'</span><time>'+safe(new Date(v.at).toLocaleString())+'</time></div><strong>'+safe(v.title)+'</strong>'+safe(v.text)+'</div>').join('')||'<p>Draft picks, finalized trades, waiver pickups and results will appear here.</p>'
 }
 function draw(){
 by('myRooms').innerHTML=data.length?'<div class=gmPair>'+data.map((x,i)=>{
 const state=x.stage==='season'?(x.sport==='NBA'?'Matchup ':'Week ')+x.period+' · '+(Date.parse(x.lock)>Date.now()?'Locks ':'Locked ')+new Date(x.lock).toLocaleString():x.stage==='draft'?(x.turn?'Your pick':'Draft')+' · #'+x.pick:x.stage==='lobby'?x.joined+' of '+x.size+' managers':x.stage==='ready'?'Set your starters':'Season complete'
 return '<div class=gmEntry style="--tone:'+color(x.color)+'"><span class=gmKicker>'+safe(x.sport)+' · '+safe(x.title)+'</span><strong>'+safe(x.name)+'</strong><p>'+safe(state)+'</p><div class=gmRow><button id="resumeGM'+i+'">Open league →</button><span class=gmTag>'+(x.offers?Number(x.offers)+' trade offer'+(x.offers===1?'':'s'):'')+'</span></div></div>'}).join('')+'</div>':'<p>Choose Fantasy above to create or join a league, or restore your manager backup to find existing teams.</p>'
 data.forEach((x,i)=>by('resumeGM'+i).onclick=()=>{
 if(access!==localStorage.getItem('scopeManager'))return panel.close()
 sessionStorage.setItem('scopeLaunch'+x.sport,x.room)
 panel.close()
 if(x.sport===league&&(!home||home.hidden)&&by('fantasyOpen'))by('fantasyOpen').click()
 else location.href=dest(x.sport,true)
 })
 stream()
 }
 async function sync(manual){
 if(!panel.open||pending||document.hidden)return
 if(access!==localStorage.getItem('scopeManager'))return panel.close()
 const id=token
 if(!access){draw();by('gmSync').textContent='No manager key on this device.';return}
 pending=true
 try{
 const out=await requestData('scope_home',{secret:access})
 if(id!==token||!panel.open)return
 if(access!==localStorage.getItem('scopeManager'))return panel.close()
 if(!Array.isArray(out?.teams))throw Error()
 data=out.teams.sort((a,b)=>Number(b.turn)-Number(a.turn)||b.offers-a.offers)
 const sig=JSON.stringify(data)+data.map(x=>Date.parse(x.lock)>Date.now()).join()
 if(manual||last!==sig){draw();last=sig}
 by('gmSync').textContent='Checks every 15 seconds while visible · Updated '+new Date().toLocaleTimeString()
 }catch{if(id===token&&panel.open)by('gmSync').textContent='Could not update leagues. Try Refresh.'}
 finally{if(id===token)pending=false}
 }
 panel.onclose=()=>{token++;pending=false;data=[];access='';panel.innerHTML=''}
 setInterval(()=>sync(false),15000)
 window.addEventListener('storage',e=>{if(e.key==='scopeManager'&&panel.open)panel.close();if(e.key==='scopeFavoriteTeams')window.dispatchEvent(new Event('scopeFavorite'))})
 const door=(where,id,label)=>{if(where){const b=document.createElement('button');b.id=id;b.textContent=label;b.onclick=open;where.prepend(b)}}
 door(home?.querySelector('.scopeTop .links'),'myGMnav','My GM')
 if(home){const b=document.createElement('button');b.id='myGMdoor';b.textContent='My GM →';b.onclick=open;home.querySelector('#fantasyLeagues')?.append(b)}
 door(by('fanControls'),'myGMtools','My GM')
 if(new URLSearchParams(location.search).get('gm')==='1'&&home&&!home.hidden)open()
})()


;(()=>{
const $=id=>document.getElementById(id),fb=!!$('app'),lg=fb?'NFL':'NBA',home=$('home'),h=x=>String(x??'').replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';')
const st=document.createElement('style')
st.textContent=`
.fsScores,.fsCorner,#arenaModal,#draftShow,.fsMenu{--mint:#94f7e7;--rose:#ff78ad;color:#f5f9ff;font:500 14px/1.5 system-ui;box-sizing:border-box}
.fsScores{max-width:1332px;margin:0 auto 14px;display:flex;gap:8px;align-items:stretch}
.fsGames{display:flex;gap:6px;overflow-x:auto;scrollbar-width:thin;min-width:0;flex:1;scroll-snap-type:x proximity}
.fsScores button,#arenaModal button,#arenaModal select,.fsCorner button,.fsMenu button{font:700 13px/1.35 system-ui;letter-spacing:0;text-transform:none;min-height:36px;padding:9px 13px;width:auto;background:#12263c;border:1px solid #ffffff30;border-radius:9px;color:white;cursor:pointer}
.fsGames button{min-width:144px;text-align:left;scroll-snap-align:start;background:linear-gradient(125deg,#17273be6,#101322e6);font-variant-numeric:tabular-nums;padding:6px 11px}
.fsGames button b{display:flex;gap:5px;align-items:center}.fsGames img{width:19px;height:19px;object-fit:contain}.fsGames i{margin-left:auto;font-style:normal}
.fsGames button:hover,#arenaModal button:hover,.fsScores button:focus-visible,.fsMenu button:hover{border-color:var(--mint)}
.fsGames small,#arenaModal small,.fsCorner small,#draftShow small{font:800 11px/1.35 system-ui;color:var(--mint);letter-spacing:.05em;text-transform:uppercase}
.fsScores .fsHub,#arenaModal .on,.fsMenu .on{background:var(--accent,#94f7e7);color:#06182b}
.fsScores .fsHot small,.fsUrgent{color:#ff8caa;animation:fsFlare 2s ease-in-out infinite alternate}
#arenaModal{width:min(790px,96vw);max-width:96vw;height:auto;max-height:90dvh;margin:auto;padding:20px;border-radius:18px;background:radial-gradient(ellipse at 95% 0,#49203e,transparent 45%),#091524;border:1px solid #56899d;overflow:auto;text-align:left}
#arenaModal::backdrop{background:#020815ca;backdrop-filter:blur(8px)}
#arenaModal .arRow,.fsCorner,.fsMenu{display:flex;flex-wrap:wrap;align-items:center;gap:8px}
#arenaModal h2,.fsCorner h2,#draftShow strong{font:bold italic clamp(23px,4vw,36px)/1.05 system-ui;letter-spacing:-.045em;color:white;margin:6px 0 12px;text-transform:uppercase}
#arenaModal h3{font:800 18px/1.2 system-ui;margin:14px 0 7px;color:white}
#arenaModal article,.fsCorner,.fsMenu{margin:12px 0;padding:16px;border:1px solid #ffffff21;border-radius:14px;background:linear-gradient(110deg,#21395488,#0c122390);backdrop-filter:blur(13px)}
#arenaModal p{margin:8px 0;color:#d5dfef}#arenaModal a,.fsCorner a{color:#90e9ff}
#arenaModal .arMeter{background:#334459;border-radius:8px;height:7px;margin:8px 0;overflow:hidden}
.arMeter i{height:100%;display:block;background:linear-gradient(90deg,#62e8e1,#ff74ad);transform-origin:left;animation:arRise .65s ease-out}
.fsCorner{background:radial-gradient(ellipse at 87% 0,#71224477,transparent 55%),#0c1926;justify-content:space-between}
.fsCorner div{max-width:580px}.fsCorner p{font-size:14px;margin:6px 0}.fsCorner a{display:inline-block;margin:5px 12px 5px 0}
.fsMenu{max-width:1332px;margin:10px auto;padding:8px}.fsMenu small{margin-left:auto}
#draftShow{position:fixed;z-index:12000;bottom:20px;left:50%;transform:translateX(-50%);width:min(540px,94vw);background:linear-gradient(110deg,#0b2133f7,#41142df9);border:1px solid #83e5de;border-radius:14px;padding:18px;box-shadow:0 12px 45px #0009;animation:arPop .3s ease-out;pointer-events:none}
#draftShow strong{display:block;font-size:24px}#draftShow img{float:right;width:55px;height:55px;object-fit:contain}
#arenaModal .arFace{float:right;width:96px;max-height:105px;object-fit:contain}
@keyframes arRise{from{transform:scaleX(0)}}@keyframes arPop{from{bottom:-50px;opacity:0}}@keyframes fsFlare{to{opacity:.68}}
@media(min-width:1650px){.fsMenu{position:fixed;top:25%;left:8px;width:136px;z-index:40;flex-direction:column;align-items:stretch;background:#0a1729eb}.fsMenu small{margin:0}}
@media(max-width:650px){.fsScores .fsHub{padding:7px;width:76px}.fsMenu{flex-wrap:nowrap;overflow:auto}.fsMenu button{flex:none}.fsMenu small{display:none}#arenaModal{padding:12px}}
@media(prefers-reduced-motion:reduce){.fsUrgent,.fsScores .fsHot small,.arMeter i,#draftShow{animation:none!important}}
`
st.textContent+=`.fsMenu.folded button:not(:last-of-type),.fsMenu.folded small{display:none}
.fsMenu .fold{order:-1;color:#91fcea}
.fsStudio header{isolation:isolate;overflow:hidden}
.fsBeams{position:absolute;pointer-events:none;inset:0;overflow:hidden;z-index:0;perspective:430px;opacity:.48}
.fsBeams i{position:absolute;inset:0;background:conic-gradient(from 165deg at 50% -8%,transparent 0deg,rgba(var(--glow),.36) 16deg,transparent 30deg);animation:beamSweep 11s infinite alternate ease-in-out;transform-origin:50% 0}
.fsBeams i:nth-child(2){left:45%;animation-delay:-7s}
.fsBeams i:nth-child(3){right:60%;animation-delay:-4s}
.fsBeams b{position:absolute;bottom:-32%;height:64%;left:-20%;width:140%;transform:rotateX(62deg);border-radius:50%;border:3px solid var(--accent);box-shadow:0 0 35px var(--accent),0 -20px 0 #182c4999,0 -22px 0 #ffffff66,0 -43px 0 #19254488,0 -46px 0 var(--accent);background:repeating-linear-gradient(90deg,#83eaff66 0 1px,transparent 1px 8%),repeating-linear-gradient(#fff4 0 1px,transparent 1px 21%)}
@keyframes beamSweep{from{transform:rotate(-26deg)}to{transform:rotate(29deg)}}
@media(prefers-reduced-motion:reduce){.fsBeams i{animation:none}}
html.paused .fsBeams i{animation-play-state:paused}
#arenaModal select{max-width:100%}#arenaModal label{max-width:100%;overflow-wrap:anywhere}
.fsStudio .fsMenu{box-shadow:0 10px 25px #0002}
.fsCorner .byline{border-left:2px solid #f473ae;padding-left:12px}
`
document.head.append(st)
document.querySelector(fb?'#app header':'header .hero')?.insertAdjacentHTML('afterbegin','<span aria-hidden="true" class="fsBeams"><i></i><i></i><i></i><b></b></span>')
const dlg=document.createElement('dialog');dlg.id='arenaModal';dlg.setAttribute('aria-label','Full Scope game center');document.body.append(dlg)
const strip=(anchor,sport)=>{
 if(!anchor)return
 const row=document.createElement('div');row.className='fsScores';row.dataset.sport=sport;row.innerHTML='<button class=fsHub>Scores<br>+ Picks</button><div class=fsGames>Checking games…</div><button aria-label="More games">›</button>'
 anchor.after(row);row.firstChild.onclick=()=>open('Games',sport);row.lastChild.onclick=()=>{let g=row.children[1];g.scrollBy({left:g.scrollLeft+g.offsetWidth>=g.scrollWidth-5?-g.scrollWidth:300,behavior:'smooth'})}
}
strip(home?.querySelector('.wire'),'');strip($('gmTicker'),lg)
const menu=document.createElement('div');menu.className='fsMenu';$('gmTicker').nextElementSibling.after(menu)
menu.innerHTML='<button class=on>GM Hub</button><button>What if?</button><button>Players</button><button>Daily</button><button>Rankings</button><button>Draft night</button><small></small>'
const tabs=['Games','What if?','Players','Daily','Rankings','Draft night']
Array.from(menu.querySelectorAll('button')).forEach((b,i)=>b.onclick=()=>open(tabs[i],lg))
const fold=document.createElement('button');fold.className='fold';fold.textContent='− Tools';fold.setAttribute('aria-expanded','true');menu.append(fold)
fold.onclick=()=>{const folded=menu.classList.toggle('folded');fold.textContent=folded?'+ Tools':'− Tools';fold.setAttribute('aria-expanded',String(!folded))}
if(home){
 const corner=document.createElement('section');corner.className='fsCorner';corner.id='nickCorner'
 corner.innerHTML='<div><small>By Nick Torrey</small><h2>Nick’s Corner</h2><p id=nickFeature></p><a href="#magazines">Preview The Rotation ↓</a><a href="https://thefullscope.substack.com/archive" target="_blank" rel="noopener">Columns ↗</a></div><div><button>Daily challenges</button> <button>GM rankings</button><p><a href="./?sport=basketball&fantasy=1&beat=1">Beat Nick · NBA</a><a href="./football.html?fantasy=1&beat=1#draft">Beat Nick · NFL</a></p><small id=monthStar></small></div>'
 home.querySelector('.read').before(corner);const article=home.querySelector('.stories a');if(article){const a=article.cloneNode(true);a.querySelector('img')?.remove();a.className='';$('nickFeature').append(a)}
 corner.querySelector('button').onclick=()=>open('Daily','');corner.querySelectorAll('button')[1].onclick=()=>open('Rankings','')
}
let token,cache,tab='Games',scope='',openGame='',stamp=0,mutating=false
const today=()=>new Date().toLocaleDateString('sv-SE',{timeZone:'America/New_York'})
const fav=()=>{try{return JSON.parse(localStorage.scopeFavoriteTeams||'{}')}catch{return {}}}
const icon=(s,k)=>'<img alt="" loading="lazy" onerror="this.remove()" src="https://a.espncdn.com/i/teamlogos/'+s.toLowerCase()+'/500/scoreboard/'+encodeURIComponent(k.toLowerCase())+'.png">'
const date=g=>new Date(g.tip).toLocaleString(undefined,{weekday:'short',hour:'numeric',minute:'2-digit'})
const live=g=>g.phase==='in'&&Date.now()-Date.parse(g.checked)<300000
const label=g=>g.phase==='pre'?date(g):g.phase==='in'&&!live(g)?'Delayed':g.detail
function sorted(filter){
 const prefs=fav()
 const rank=g=>(live(g)?0:g.phase==='pre'?2:4)-([g.a,g.b].includes(prefs[g.s])?1:0)
 return (cache?.games||[]).filter(g=>!filter||g.s===filter).sort((a,b)=>rank(a)-rank(b)||(a.phase==='pre'?1:-1)*(Date.parse(a.tip)-Date.parse(b.tip)))
}
function draw(){
 for(const row of document.querySelectorAll('.fsScores')){
 const g=row.children[1],x=g.scrollLeft
 const games=sorted(row.dataset.sport)
 g.innerHTML=games.map(r=>'<button data-game="'+r.id+'" class="'+(live(r)?'fsHot':'')+'"><small>'+r.s+' · '+h(label(r))+'</small>'+[r.a,r.b].map((k,i)=>'<b>'+icon(r.s,k)+h(k)+'<i>'+(r.phase==='pre'?r.mine===k?'✓':'':h(i?r.sb:r.sa))+'</i></b>').join('')+'</button>').join('')||'No recent scores or upcoming games available.'
 g.scrollLeft=x;g.querySelectorAll('button').forEach(b=>b.onclick=()=>open('Games',row.dataset.sport,b.dataset.game))
 }
 const star=cache?.star;if($('monthStar'))$('monthStar').textContent=star?'GM of the month · '+star.tag+' · '+star.month_wins+' correct':'GM of the month · awaiting results'
 menu.querySelector('small').textContent=(fav()[lg]||lg)+' / '+(cache?.streak||0)+' day streak'
}
async function load(kind_id='',ref_id='',vote=''){
 if(mutating||document.hidden&&!kind_id)return
 const ticket=++stamp
 if(kind_id)mutating=true
 try{
 token=localStorage.scopeManager
 if(!token){token=Array.from(crypto.getRandomValues(new Uint8Array(32)),n=>n.toString(16).padStart(2,'0')).join('');localStorage.scopeManager=token}
 const result=await requestData('scope_arena',{token,kind_id,ref_id,vote})
 if(ticket!==stamp)return
 if(result?.error)throw Error(result.error)
 if(!Array.isArray(result?.games))throw Error()
 cache=result;draw()
 if(dlg.open&&(kind_id||tab==='Games'||tab==='Daily'||!$('arBody')?.children.length||$('arBody')?.textContent.startsWith('Waiting')))paint()
 }catch(e){if(!cache)draw();if(dlg.open&&$('arenaMsg'))$('arenaMsg').textContent='Unable to update. Check the game lock and retry.'}
 finally{if(kind_id)mutating=false}
}
function open(t,l,id=''){
 tab=t;scope=l;openGame=id
 if(!dlg.open)dlg.showModal()
 paint();dlg.scrollTop=0;if(!cache||cache.date!==today())load()
}
function paint(){
 const y=dlg.scrollTop
 dlg.innerHTML='<div class=arRow><small>THE FULL SCOPE / '+(scope||'NBA + NFL')+'</small><button style="margin-left:auto" id=arExit>Close</button></div><h2>'+h(tab)+'</h2><div class=arRow>'+tabs.filter(t=>scope||['Games','Daily','Rankings'].includes(t)).map(t=>'<button data-tab="'+t+'" class="'+(t===tab?'on':'')+'">'+t+'</button>').join('')+'</div><div id=arenaMsg role=status></div><div id=arBody></div>'
 $('arExit').onclick=()=>dlg.close();dlg.querySelectorAll('[data-tab]').forEach(b=>b.onclick=()=>open(b.dataset.tab,scope))
 const box=$('arBody')
 if(tab==='What if?'||tab==='Players')lab(box)
 else if(tab==='Draft night')night(box)
 else if(!cache){box.innerHTML='<p>Waiting for game data…</p><button>Retry</button>';box.querySelector('button').onclick=()=>load()}
 else if(tab==='Games')gamesView(box)
 else if(tab==='Daily')daily(box)
 else ranks(box)
 dlg.scrollTop=y
}
function gamesView(box){
 const games=sorted(scope)
 box.innerHTML='<p>Pick a winner before the scheduled start. Your first pick is final. Results exclude ties. Scores may lag the broadcast.</p>'+games.sort((a,b)=>Number(b.id===openGame)-Number(a.id===openGame)).map(g=>{
 const can=g.phase==='pre'&&!g.mine&&Date.now()<Date.parse(g.tip)
 return '<article><small>'+g.s+' · '+h(label(g))+'</small><h3>'+h(g.a)+' '+(g.phase==='pre'?'':g.sa)+' at '+h(g.b)+' '+(g.phase==='pre'?'':g.sb)+'</h3>'+(can?[g.a,g.b].map(k=>'<button data-vote="'+h(k)+'" data-id="'+g.id+'">Pick '+h(k)+'</button> ').join(''):(g.mine?'Your pick · '+h(g.mine):'Picks closed'))+' <a target="_blank" rel="noopener" href="https://www.espn.com/'+g.s.toLowerCase()+'/game/_/gameId/'+g.id+'">Game details ↗</a><p>Updated '+new Date(g.checked).toLocaleTimeString()+'</p></article>'
 }).join('')
 box.querySelectorAll('[data-vote]').forEach(b=>b.onclick=()=>load('pick',b.dataset.id,b.dataset.vote))
}
const quizzes=[['Which draft has a lottery?','NBA','NFL','Both',0],['How many points is a touchdown worth?','3','6','7',1],['What does a triple-double require?','Three double-digit categories','Three dunks','Three games',0],['How many players per team are on the court in basketball?','6','7','5',2],['Which position normally snaps the football?','Tackle','Center','Quarterback',1],['How many minutes in an NBA regulation game?','40','48','60',1],['How many points is a safety worth in football?','2','3','1',0]]
function daily(box){
 const day=Math.floor(Date.parse(cache.date)/86400000),q=quizzes[day%quizzes.length],p=3+day%14,early=12+day%6,late=21+day%8
 const value=n=>Math.round(1000/Math.sqrt(n))
 const options=[value(early)+value(late),value(p+3),value(early)+value(29)+value(30)]
 const target=value(p),best=options.reduce((i,x,j)=>Math.abs(x-target)<Math.abs(options[i]-target)?j:i,0)
 const poll=['Build around a rookie or trade for a veteran?','Which matters most in a rebuild?','What should Nick cover next?'][day%3]
 const questions=[['quiz',q[0],q.slice(1,4),q[4]],['trade','Trade No. '+p+' for the closest package. Value = 1,000 ÷ √pick, rounded per pick.',['Nos. '+early+' + '+late,'No. '+(p+3),'Nos. '+early+' + 29 + 30'],best],['poll',poll,[['Rookie','Veteran','Depends on the cap'],['Draft capital','Coaching','Cap room'],['NBA','NFL','Both']][day%3]],['draft','Grade the move · Take a developmental QB at No. '+p+' behind an established starter.',['A · Plan ahead','B · Depends on fit','C · Address a need now']]]
 box.innerHTML='<p>'+cache.date+' · Resets at midnight Eastern. Vote once per question.</p>'+questions.map(([kind,title,labels,answer])=>{
 const rows=cache.votes.filter(x=>x.kind===kind),mine=rows.find(x=>x.mine),total=rows.reduce((a,b)=>a+b.n,0)
 return '<article><small>'+kind+' / '+total+' votes</small><h3>'+title+'</h3>'+labels.map((x,i)=>'<button data-kind="'+kind+'" data-n="'+i+'" '+(mine?'disabled':'')+' class="'+(+mine?.choice===i?'on':'')+'">'+x+(mine?' · '+(rows.find(r=>+r.choice===i)?.n||0):'')+'</button> ').join('')+(mine&&answer!=null?'<p>'+(answer===+mine.choice?'Correct':'Answer · '+labels[answer])+(kind==='trade'?' · Target '+target+', packages '+options.join(' / '):'')+'</p>':'')+'</article>'
 }).join('')
 box.querySelectorAll('[data-kind]').forEach(b=>b.onclick=()=>load(b.dataset.kind,cache.date,b.dataset.n))
}
function ranks(box){
 const w=cache.me?.w||0,l=cache.me?.l||0,streak=cache.streak
 box.innerHTML='<article><small>Your GM profile · '+cache.tag+'</small><h2>'+w+' W / '+l+' L</h2><p>'+streak+' day participation streak · '+[streak?'First entry':'Make your first prediction',streak>=3?'Three straight days':'',w>=5?'Five wins':'',w>=20?'Scout':''].filter(Boolean).join(' · ')+'</p><button id=shareGM>Share record</button></article><h3>Global predictions · Top 25</h3><p>Sorted by wins, then fewest losses. Public standings show anonymous GM codes.</p>'+cache.leaders.map((x,i)=>'<p>'+(i+1)+' · GM '+x.tag+' — '+x.w+' W / '+x.l+' L</p>').join('')+'<p>Head-to-head · Compare results on the same completed games. Enter a friend’s public GM code. Matching picks count as ties.</p><input id=opGM maxlength=8 placeholder="GM code" style="max-width:100%;padding:8px"><button id=compareGM>Compare</button><p id=duelGM></p>'
 $('compareGM').onclick=async()=>{
 const opponent=$('opGM').value.trim().toLowerCase(),out=$('duelGM')
 if(!/^[0-9a-f]{8}$/.test(opponent)||opponent===cache.tag){out.textContent='Enter another manager’s eight-character code.';return}
 try{const r=await requestData('scope_duel',{token,opponent});out.textContent=r.played?r.played+' common games · '+r.wins+' wins / '+r.losses+' losses / '+r.ties+' ties':'No shared results yet. Both managers must pick the same games.'}catch{out.textContent='Unable to load matchup.'}
 }
 $('shareGM').onclick=async()=>{const text='The Full Scope · GM '+cache.tag+' · '+w+' wins / '+l+' losses · https://therotationnba.github.io/draft/';try{await navigator.clipboard.writeText(text);$('shareGM').textContent='Copied'}catch{$('duelGM').textContent=text}}
}
const money=x=>x==null?'Unknown':'$'+(x/1e6).toFixed(2)+'M'
const meter=n=>'<div class=arMeter><i style="width:'+Math.min(100,Math.max(0,n))+'%"></i></div>'
function lab(box){
 const names=fb?Object.keys(T):Object.keys(clubs)
 const roster=fb?R.map((p,i)=>({team:p[0],name:p[1],pos:p[2],cash:p[6],id:p[3],val:p[6]?Math.max(1,p[6]/1e6*(p[2]==='QB'?1.6:1)*Math.max(.45,1-Math.max(0,p[4]-27)*.075)):0})):s.roster.map(p=>({team:p.owner,name:p.name,pos:sheet(p)?.[2]||'—',cash:p.salary,val:Number(p.value)||0}))
 const base=fav()[lg]||(fb?mine:s.control[0])||(fb?'DAL':'SAS')
 const opts=names.map(k=>'<option>'+h(k)+'</option>').join('')
 const model=tab==='What if?'
 box.innerHTML='<article><div class=arRow><label>Team <select id=arTeam>'+opts+'</select></label><label>Player <select id=arP></select></label></div><div id=arCard></div></article>'+(model?'<article><div class=arRow><label>Scenario <select id=arMode><option>Swap players</option><option>Injury</option></select></label><label id=arOther>Partner <select id=arB>'+opts+'</select> <select aria-label="Receive" id=arQ></select></label></div><div id=arResult></div></article>':'')+'<article id=arFit></article>'
 $('arTeam').value=names.includes(base)?base:names[0]
 const list=k=>roster.filter(x=>x.team===k).sort((a,b)=>b.val-a.val)
 function fill(id,k){
 const field=$(id);field.replaceChildren()
 for(const p of list(k))field.add(new Option(p.name+' · '+p.pos,roster.indexOf(p)))
 }
 function view(){
 const k=$('arTeam').value,a=roster[+$('arP').value],club=list(k)
 if(!club.length||!a){$('arCard').textContent='No roster available.';return}
 const max=Math.max(...club.map(x=>x.val),1),stats=window.scopeFeed?.[lg]?.[a.name],stat=stats?.[2],gp=stats?.[1]
 const img=fb?face(a.id,'nfl'):portrait(a.name,true)
 const fields=fb?['Pass yards','Pass TD','INT','Rush yards','Rush TD','Receptions','Receiving yards','Receiving TD']:['Points','Rebounds','Assists','Steals','Blocks']
 $('arCard').innerHTML='<span class=arFace>'+img+'</span><h3>'+h(a.name)+'</h3><p>'+h(a.pos)+' · '+h(k)+' · '+money(a.cash)+' '+(fb?'2027 cap hit':'salary')+'</p><small>Roster value · '+Math.round(100*a.val/max)+' / 100 on this team</small>'+meter(100*a.val/max)+(gp?'<p>'+fields.map((x,i)=>stat[i]?x+' '+(stat[i]/gp).toFixed(1):'').filter(Boolean).join(' · ')+' per game · '+gp+' games</p>':'<p>No recent box-score sample.</p>')
 const needs=fb?needsFor(k):depth(k)
 const pool=fb?B.filter((x,i)=>!historyP.includes(i)).slice(0,12).map(x=>[x[0],x[1],priority(needs,x[1])]):avail().slice(0,12).map(x=>[x.split(' — ')[0],x.split(' — ')[1],need(needs,x.split(' — ')[1])])
 const pick=pool.map(([name,pos,n],i)=>({name,pos,score:n*8-i})).sort((a,b)=>b.score-a.score)[0]
 const deals=club.filter(p=>p.cash>0&&p.val>0).sort((a,b)=>b.val/b.cash-a.val/a.cash).slice(0,3)
 $('arFit').innerHTML='<small>Draft recommendation / '+h(k)+'</small><h3>'+h(pick?pick.name+' · '+pick.pos:'Board complete')+'</h3><p>Ranks the first 12 available players with up to eight spots of credit for positional need.</p><small>Value per cap dollar</small><p>'+deals.map(x=>h(x.name)+' · '+money(x.cash)).join('<br>')+'</p><p>'+(fb?'Football value uses cap hit, an age discount after 27 and a 1.6× QB weight. This favors younger QBs.':'Basketball uses the simulator’s player values and salaries.')+' Treat the shortlist as a starting point for scouting.</p>'
 if(!model)return
 const injury=$('arMode').value==='Injury',j=$('arB').value,b=roster[+$('arQ').value]
 $('arOther').hidden=injury
 if(!injury&&(j===k||!b)){ $('arResult').textContent='Choose another team.';return }
 const sum=arr=>arr.reduce((n,p)=>n+p.val,0)
 const totals=names.map(t=>({t,v:sum(list(t))})),delta=(injury?0:b.val)-a.val
 const project=change=>{
 const field=totals.map(r=>({t:r.t,v:Math.max(1,r.v+(r.t===k?change:!injury&&r.t===j?-change:0))})).sort((x,y)=>y.v-x.v)
 const v=field.find(r=>r.t===k).v,season=fb?17:82
 return {rank:field.findIndex(r=>r.t===k)+1,wins:(field.filter(r=>r.t!==k).reduce((z,r)=>z+v/(v+r.v),0)*season/(field.length-1)).toFixed(1),odds:(100*v**3/field.reduce((n,r)=>n+r.v**3,0)).toFixed(1),field}
 }
 const before=project(0),after=project(delta)
 let note=''
 if(!injury){
 const alt=list(j).filter(x=>x!==b).sort((x,y)=>Math.abs(x.val-a.val)-Math.abs(y.val-a.val))[0]
 note='<p>'+h(k)+' receives '+h(b.name)+' · '+(delta>=0?'+':'')+delta.toFixed(1)+' value. '+h(j)+' receives '+h(a.name)+' · '+(-delta>=0?'+':'')+(-delta).toFixed(1)+' value.</p><p>Depth changes · '+h(k)+' gains '+h(b.pos)+' and sends '+h(a.pos)+'. '+h(j)+' makes the reverse move.</p>'+(alt&&Math.abs(alt.val-a.val)<Math.abs(delta)?'<p>Closer counteroffer · Ask for '+h(alt.name)+' instead. Value gap falls to '+Math.abs(alt.val-a.val).toFixed(1)+'.</p>':'')
 }
 $('arResult').innerHTML='<h3>'+h(k)+' · '+before.wins+' → '+after.wins+' projected wins</h3>'+meter(after.wins*100/(fb?17:82))+'<p>League rank '+before.rank+' → '+after.rank+' · Title estimate '+before.odds+'% → '+after.odds+'%</p>'+note+'<details><summary>Model and projected standings</summary><p>Illustration only. Sum roster values, assume equal opponent frequency and split each matchup in proportion to the two teams’ values. Title share equals cubed team value divided by the sum of all cubes. No playoff path, cap or trade validation. Check terms in Trades.</p>'+after.field.map((r,i)=>'<p>'+(i+1)+' · '+h(r.t)+' · '+r.v.toFixed(1)+'</p>').join('')+'</details>'
 }
 $('arTeam').onchange=()=>{fill('arP',$('arTeam').value);view()};$('arP').onchange=view
 if(model){$('arB').value=names.find(k=>k!==$('arTeam').value);$('arMode').onchange=$('arQ').onchange=view;$('arB').onchange=()=>{fill('arQ',$('arB').value);view()};fill('arQ',$('arB').value)}
 $('arTeam').onchange()
}
let timerID
function reveal(title,who,k){
 if(document.hidden||home&&!home.hidden||localStorage.fsNight==='off')return
 let node=$('draftShow')
 if(!node){node=document.createElement('aside');node.id='draftShow';node.setAttribute('role','status');document.body.append(node)}
 node.innerHTML=(k?icon(lg,k):'')+'<small>'+h(title)+'</small><strong>'+h(who)+'</strong>'
 clearTimeout(timerID);timerID=setTimeout(()=>node.remove(),3600)
}
window.scopeReveal=reveal
function night(box){
 box.innerHTML='<article><small>Draft night / '+lg+'</small><h3>Run a televised pick</h3><p>Start a five-second countdown and let Our GM select the next available prospect. This advances your simulator by one pick.</p><button id=arClock>Start countdown</button> <button id=arToggle></button><p>Use Sound in the simulator to enable crowd audio.</p><h2 id=arTime></h2></article>'
 const update=()=>$('arToggle').textContent=localStorage.fsNight==='off'?'Enable reveals':'Disable reveals'
 update();$('arToggle').onclick=()=>{localStorage.fsNight=localStorage.fsNight==='off'?'on':'off';update()}
 $('arClock').onclick=()=>{
 if(fb)stop();else pauseDraft()
 const start=fb?historyP.length:current()?.n
 if(fb?start>=limit:!start||!avail().length){$('arTime').textContent='Draft complete';return}
 let n=5;const field=$('arTime');field.textContent=n;$('arClock').disabled=true
 const id=setInterval(()=>{
 if(!dlg.open||!field.isConnected||start!==(fb?historyP.length:current()?.n)){clearInterval(id);return}
 field.textContent=--n
 if(!n){clearInterval(id);dlg.close();if(fb)pick(null,false);else next()}
 },1000)
 }
}
const brief=async()=>{
 const rows=await readWire(),prefs=fav()
 for(const row of document.querySelectorAll('.fsScores')){
 let tag=row.nextElementSibling
 if(!tag?.classList.contains('arBrief')){tag=document.createElement('details');tag.className='arBrief';tag.style.cssText='max-width:1332px;margin:0 auto 12px;padding:8px 12px;border-radius:10px;background:#12223595;color:#edfbff';row.after(tag)}
 const scoped=rows.filter(x=>!row.dataset.sport||row.dataset.sport===x.league.toUpperCase())
 const matches=scoped.filter(x=>{const k=prefs[x.league.toUpperCase()],name=TEAMNAMES[x.league]?.[k];return name&&x.title.toLowerCase().includes(name.split(' ').pop().toLowerCase())})
 const breaking=scoped.filter(x=>/\bbreaking\b/i.test(x.title)&&Date.now()-Date.parse(x.posted)<7200000)
 const last=matches[0]
 if(last&&row.parentElement&&!row.closest('[hidden]')&&localStorage.fsBriefAlerts==='yes'&&localStorage['fsLast'+last.league]!==last.link){
 localStorage['fsLast'+last.league]=last.link
 if('Notification' in window&&Notification.permission==='granted')try{const alert=new Notification(last.publisher,{body:last.title});alert.onclick=()=>window.open(last.link,'_blank','noopener')}catch{}
 }
 const lead=[...new Set([...breaking,...matches,...scoped])].slice(0,5)
 tag.innerHTML='<summary style="cursor:pointer;font-weight:700">'+(breaking.length?'<span class=fsUrgent>BREAKING · </span>':'')+'Daily briefing'+(matches.length?' · '+matches.length+' favorite team alerts':'')+'</summary>'+lead.map(x=>'<p><a style="color:#a5eaff" target="_blank" rel="noopener" href="'+h(x.link)+'">'+h(x.publisher)+' · '+h(x.title)+'</a></p>').join('')
 const alertButton=document.createElement('button')
 alertButton.textContent=localStorage.fsBriefAlerts==='yes'?'Disable team alerts':'Notify me about my favorite teams'
 alertButton.onclick=async()=>{
 if(localStorage.fsBriefAlerts==='yes'){localStorage.fsBriefAlerts='no';brief();return}
 if(!Object.keys(fav()).length){alertButton.textContent='Choose a favorite in My GM first';return}
 try{
 if(!('Notification' in window)||await Notification.requestPermission()!=='granted')throw Error()
 localStorage.fsBriefAlerts='yes';brief()
 }catch{alertButton.textContent='Browser notifications unavailable'}
 }
 tag.append(alertButton)
 }
}
const TEAMNAMES={"nba": {"ATL": "Atlanta Hawks", "BOS": "Boston Celtics", "BKN": "Brooklyn Nets", "CHA": "Charlotte Hornets", "CHI": "Chicago Bulls", "CLE": "Cleveland Cavaliers", "DAL": "Dallas Mavericks", "DEN": "Denver Nuggets", "DET": "Detroit Pistons", "GSW": "Golden State Warriors", "HOU": "Houston Rockets", "IND": "Indiana Pacers", "LAC": "LA Clippers", "LAL": "Los Angeles Lakers", "MEM": "Memphis Grizzlies", "MIA": "Miami Heat", "MIL": "Milwaukee Bucks", "MIN": "Minnesota Timberwolves", "NOP": "New Orleans Pelicans", "NYK": "New York Knicks", "OKC": "Oklahoma City Thunder", "ORL": "Orlando Magic", "PHI": "Philadelphia 76ers", "PHX": "Phoenix Suns", "POR": "Portland Trail Blazers", "SAC": "Sacramento Kings", "SAS": "San Antonio Spurs", "TOR": "Toronto Raptors", "UTA": "Utah Jazz", "WAS": "Washington Wizards"}, "nfl": {"ARI": "Arizona Cardinals", "ATL": "Atlanta Falcons", "BAL": "Baltimore Ravens", "BUF": "Buffalo Bills", "CAR": "Carolina Panthers", "CHI": "Chicago Bears", "CIN": "Cincinnati Bengals", "CLE": "Cleveland Browns", "DAL": "Dallas Cowboys", "DEN": "Denver Broncos", "DET": "Detroit Lions", "GB": "Green Bay Packers", "HOU": "Houston Texans", "IND": "Indianapolis Colts", "JAX": "Jacksonville Jaguars", "KC": "Kansas City Chiefs", "LV": "Las Vegas Raiders", "LAC": "Los Angeles Chargers", "LAR": "Los Angeles Rams", "MIA": "Miami Dolphins", "MIN": "Minnesota Vikings", "NE": "New England Patriots", "NO": "New Orleans Saints", "NYG": "New York Giants", "NYJ": "New York Jets", "PHI": "Philadelphia Eagles", "PIT": "Pittsburgh Steelers", "SF": "San Francisco 49ers", "SEA": "Seattle Seahawks", "TB": "Tampa Bay Buccaneers", "TEN": "Tennessee Titans", "WSH": "Washington Commanders"}}
const nickContent={takes:[],player:'',mock:'',preview:'',podcast:'',video:''}
if(home){
 const story=$('nickFeature')
 for(const [label,value] of [['Player of the week',nickContent.player],['Magazine preview',nickContent.preview],...nickContent.takes.map(t=>['Nick’s take',t])])if(value){const n=document.createElement('p');n.className='byline';n.textContent=label+' · '+value;story.append(n)}
 for(const [label,href] of [['Nick’s mock draft',nickContent.mock],['Podcast',nickContent.podcast],['Video',nickContent.video]])if(href.startsWith('https://')){const n=document.createElement('a');n.textContent=label+' ↗';n.href=href;n.target='_blank';n.rel='noopener';story.append(n)}
}
load();brief();setInterval(()=>{if(!document.hidden)load()},60000);setInterval(()=>{if(!document.hidden)brief()},900000)
window.addEventListener('scopeFavorite',()=>{draw();brief()})
})()

})();
;(()=>{
 const style=document.createElement('style')
 style.textContent=`
#home .scopeTop{padding:16px 0}
#home .brand:before{content:"";display:inline-block;width:.69em;height:.69em;margin-right:.35em;border-radius:50%;background:radial-gradient(circle,#ff5587 16%,transparent 18% 42%,#79ffec 44% 56%,transparent 58%),conic-gradient(#75ffe7 18%,transparent 18% 25%,#75ffe7 25% 43%,transparent 43% 50%,#75ffe7 50% 68%,transparent 68% 75%,#75ffe7 75% 93%,transparent 93%);box-shadow:0 0 15px #49dfd844}
#home .scopeTop .links{gap:clamp(9px,1.2vw,21px)}
#home .arena .lane{--edge:#ff9664;background:radial-gradient(ellipse at 15% 65%,#772447,transparent 80%),#080e1d;isolation:isolate}
#home .arena .lane:nth-child(2){--edge:#67ffde;background:radial-gradient(ellipse at 85% 65%,#095c67,transparent 80%),#080e1d}
#home .arena .lane:after{background:linear-gradient(0deg,#050a18 0%,#060d1ace 17%,transparent 70%),linear-gradient(270deg,#070e19 0%,transparent 57%)}
#home .arena .lane:nth-child(2):after{background:linear-gradient(0deg,#050a18 0%,#060d1ace 17%,transparent 70%),linear-gradient(90deg,#070e19 0%,transparent 57%)}
#home .arena .lane small:first-child{font:800 13px monospace;color:var(--edge);display:flex;align-items:center;gap:9px;text-shadow:0 1px 6px #000}
#home .arena .lane small:first-child:before{content:"";width:26px;height:10px;transform:skewX(-22deg);background:repeating-linear-gradient(90deg,var(--edge) 0 5px,transparent 5px 9px)}
#home .arena .lane small:last-child{padding:9px 16px;color:#071124;background:var(--edge);border-radius:5px;letter-spacing:.09em;font-size:11px}
#home .arena .lane b{margin:8px 0 16px;text-shadow:0 4px 18px #01050d}
#home .arena .lane:is(:focus-visible,:hover) small:last-child{box-shadow:0 0 22px color-mix(in srgb,var(--edge) 40%,transparent);background:white}
#home .arena .seal{z-index:2}
#home .arena .tag{z-index:3}
#home .arena .orbit{position:absolute;width:27%;aspect-ratio:1;left:50%;top:40%;translate:-50% -50%;border-radius:50%;pointer-events:none;background:repeating-conic-gradient(#b2f9ff66 0 .35deg,transparent .35deg 4deg);mask:radial-gradient(closest-side,transparent 96%,black 96.5%);z-index:1}
#home .orbit:after{content:"";position:absolute;inset:0;border-radius:50%;background:conic-gradient(#62ffe5,transparent 15%,transparent 49%,#ff437b 50%,transparent 67%)}
@media(prefers-reduced-motion:no-preference){html:not(.paused) #home .orbit{animation:scopeDial 48s linear infinite}}
@keyframes scopeDial{to{rotate:360deg}}
#home .scopeFantasy,#home .read,.fsStudio .fsMenu,.fsStudio .fsAction a:not([aria-current=page]),.fsStudio #fanControls{background:linear-gradient(115deg,#142941ed,#080f20f7),#091427;border:1px solid #84d9ff44;box-shadow:inset 0 1px #ffffff0a,0 8px 24px #02081935}
#home .scopeFantasy{border-left:3px solid #6afbe4}
#home .read{border-left:3px solid #ff5185}
.fsStudio .fsAction a:not([aria-current=page]){border-bottom:2px solid var(--franchise);color:white}
.fsStudio .fsAction a:is(:hover,:focus-visible),#home .read:hover{border-color:var(--accent,#7afce8);box-shadow:0 0 20px #5fffe620}
.fsStudio .fsAction a svg{filter:drop-shadow(0 0 7px #74ebff66)}
.fsStudio .fsBeams{opacity:.3}
.fsStudio .fsRing{outline:1px dashed #ffffff55;outline-offset:12px}
#home .scopeTop .scopeJump,.fsStudio .fsMenu .scopeJump{display:inline-flex;align-items:center;gap:8px;order:-2;white-space:nowrap;border:1px solid #64ead591;background:#091929;color:#86ffeb;border-radius:8px;font:700 14px system-ui;padding:9px 12px;cursor:pointer}
.scopeJump:before{content:"";width:11px;height:11px;border-radius:50%;border:2px solid;box-shadow:5px 5px 0 -4px currentColor}
#scopeSearch{box-sizing:border-box;width:min(520px,94vw);max-height:85dvh;padding:18px;border:1px solid #6ce8de88;border-radius:18px;background:radial-gradient(ellipse at top right,#174359,transparent 55%),#081120;color:white;margin:auto;box-shadow:0 28px 100px #000b;font:16px system-ui}
#scopeSearch::backdrop{background:#030714cd;backdrop-filter:blur(7px)}
#scopeSearch label{display:flex;align-items:center;justify-content:space-between;color:#88ffe8;font:bold 13px monospace;letter-spacing:.13em}
#scopeSearch button{background:#112137;color:white;border:1px solid #ffffff44;padding:8px 13px;border-radius:8px;cursor:pointer}
#scopeSearch input{box-sizing:border-box;width:100%;padding:14px;margin:12px 0;font:16px system-ui;background:#040b17;color:white;border:1px solid #8aeeda77;border-radius:9px}
#scopeSearch div{max-height:49dvh;overflow:auto}
#scopeSearch a{display:flex;align-items:center;gap:12px;padding:13px 8px;color:white;text-decoration:none;border-bottom:1px solid #ffffff19;font-weight:650}
#scopeSearch a:after{content:"↗";margin-left:auto;color:#8ba8bd}
#scopeSearch b{color:#7efce5;font:700 12px monospace;width:46px}
#scopeSearch b.hoops{color:#ff9984}
#scopeSearch a:is(:focus,:hover){background:#1b334a;outline-offset:-2px}
@media(max-width:1100px){#home .scopeTop .links{order:3;width:100%;justify-content:center}}
@media(max-width:700px){
#home .orbit{display:none}
#home .arena .lane{min-height:190px;border:1px solid #ffffff33}
#home .arena .lane small:last-child{position:absolute;right:14px;bottom:18px;padding:9px}
#home .arena .lane b{margin:6px 0 0;font-size:clamp(21px,6.7vw,34px)}
#home .scopeTop{gap:12px;padding:12px 0}
#home .scopeTop .links{gap:10px}
#home .scopeTop .scopeJump{font-size:12px;padding:7px 9px}
#home .scopeTop .brand:before{display:none}}
@media(max-width:360px){#home .arena .lane small:last-child{font-size:9px;padding:7px}#home .scopeTop .pill{padding:9px 6px}}
`
 document.head.append(style)
 const arena=document.querySelector('#home .arena')
 arena?.insertAdjacentHTML('beforeend','<span aria-hidden="true" class="orbit"></span>')
 const modal=document.createElement('dialog')
 modal.id='scopeSearch'
 modal.setAttribute('aria-label','Jump to a Full Scope feature')
 modal.innerHTML='<label for="scopeQuery">THE FULL SCOPE / QUICK FIND<button type="button">Close</button></label><input type="search" id="scopeQuery" autocomplete="off" placeholder="Find drafts, trades, fantasy, magazines…" aria-label="Search site features"><div></div>'
 document.body.append(modal)
 const input=modal.querySelector('input'),results=modal.querySelector('div')
 const nba='./?sport=basketball',nfl='./football.html'
 const routes=[['NBA','Draft simulator',nba+'#mock'],['NFL','Draft simulator',nfl+'#draft'],['NBA','Trade machine',nba+'#desk'],['NFL','Trade machine',nfl+'#trade'],['NBA','Our GM fantasy',nba+'&fantasy=1'],['NFL','Our GM fantasy',nfl+'?fantasy=1#draft'],['NBA','Big board · Prospects',nba+'#bigBoard'],['NFL','Big board · Prospects',nfl+'#board'],['NBA','Salaries & contracts',nba+'#contracts'],['NFL','Salaries & contracts',nfl+'#clubs'],['READ','The Rotation magazines',nfl+'#magazines'],['SITE','Full Scope home',nfl+'#home']]
 routes.unshift(['NBA','Nick’s Rebuild',nba+'&play=rebuild'],['NFL','Nick’s Rebuild',nfl+'?play=rebuild'],['NBA','Sports trivia',nba+'&play=trivia'],['NFL','Sports trivia',nfl+'?play=trivia'])
 for(const tile of document.querySelectorAll('#home .shelf a'))routes.push(['READ','The Rotation · '+tile.textContent.trim().replace(/\s+/g,' '),tile.href])
 function render(){
  results.replaceChildren()
  for(const [sport,name,url] of routes){
   const tags=(sport+' '+name+' '+(sport==='NBA'?'basketball':sport==='NFL'?'football':'')).toLowerCase()
   if(!input.value.toLowerCase().trim().split(/\s+/).every(word=>tags.includes(word.replace(/^(draft|trade)s$/,'$1'))))continue
   const link=document.createElement('a'),badge=document.createElement('b')
   badge.textContent=sport
   if(sport==='NBA')badge.className='hoops'
   link.append(badge,name);link.href=url
   if(url.startsWith('https://')){link.target='_blank';link.rel='noopener'}
   link.onclick=()=>modal.close()
   results.append(link)
  }
  if(!results.children.length)results.textContent='No matches. Try NBA, NFL or fantasy.'
  results.scrollTop=0
 }
 function show(){if(document.querySelector('dialog[open]'))return;input.value='';render();modal.showModal();input.focus()}
 modal.querySelector('button').onclick=()=>modal.close()
 input.oninput=render
 input.onkeydown=e=>{if(e.key==='Escape'){e.preventDefault();modal.close()}else if(e.key==='Enter'){e.preventDefault();results.querySelector('a')?.click()}else if(e.key==='ArrowDown'){e.preventDefault();results.querySelector('a')?.focus()}}
 for(const host of document.querySelectorAll('#home .scopeTop .links,.fsMenu')){
  const btn=document.createElement('button')
  btn.className='scopeJump';btn.type='button';btn.textContent='Find';btn.title='Quick find (Ctrl or Command + K)';btn.onclick=show
  host.prepend(btn)
 }
 document.addEventListener('keydown',e=>{if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='k'&&!document.querySelector('dialog[open]')){e.preventDefault();show()}})
})()


;(()=>{
 const fb=!!document.getElementById('app'),league=fb?'NFL':'NBA',qs=new URLSearchParams(location.search)
 const path=(l,mode)=>(l==='NBA'?'./?sport=basketball&':'./football.html?')+'play='+mode
 const css=document.createElement('style')
 css.textContent=`
#home .nrShelf,.fsStudio .nrShelf{display:grid;grid-template-columns:1.5fr 1fr;gap:12px;margin:14px auto;max-width:1332px}
.nrShelf>div{padding:18px;border-radius:14px;border:1px solid #ff835f70;background:radial-gradient(ellipse at 100% 0%,#85284a88,transparent 65%),repeating-linear-gradient(115deg,#ffffff05 0 1px,transparent 1px 14px),#101525}
.nrShelf>div+div{background:radial-gradient(ellipse at top right,#16707470,transparent 70%),#0a1829;border-color:#5fffe67a}
#home .nrShelf strong{font:italic 1000 clamp(21px,2.4vw,36px)/1.1 system-ui;display:block;letter-spacing:-.05em;color:white}
#home .nrShelf p{color:#c2d0e4;margin:8px 0 14px;font:15px/1.4 system-ui}
.nrShelf a,#home .nrShelf a,#nrPlay button,#nrPlay a.nrBtn{display:inline-flex;align-items:center;justify-content:center;min-height:42px;box-sizing:border-box;font:750 14px system-ui;color:#f3f9ff;border:1px solid #536782;background:#14253a;padding:9px 14px;border-radius:9px;margin:3px 4px 3px 0;text-decoration:none;cursor:pointer;white-space:normal;max-width:100%}
#home .nrShelf a:first-of-type,.nrShelf a:first-of-type,#nrPlay .nrPrimary{background:#84ffdf;color:#061823;border-color:transparent}
#home .nrShelf>div:first-child a:first-of-type{background:#ffac7a}
.fsStudio .nrShelf{margin:8px auto}
.fsStudio .nrShelf a{margin:0;font-size:15px}
#nrPlay{box-sizing:border-box;position:fixed;inset:0;margin:auto;padding:0;width:min(730px,95vw);max-height:90dvh;color:#f5f9ff;background:#081323;border:1px solid #41627d;border-radius:18px;font:16px/1.45 system-ui;overflow:auto;overscroll-behavior:contain;text-align:left;box-shadow:0 26px 90px #000a;color-scheme:dark}
#nrPlay::backdrop{background:#030812d9;backdrop-filter:blur(8px)}
#nrPlay .nrTop{position:sticky;top:0;z-index:2;display:flex;align-items:center;justify-content:space-between;padding:8px 18px;background:#0d2136;border-bottom:1px solid #30445c}
#nrPlay .nrBody{padding:clamp(14px,3vw,26px)}
#nrPlay h2{font:italic 950 clamp(26px,4vw,42px)/1.1 system-ui;color:white;margin:0 0 12px;letter-spacing:-.04em}
#nrPlay h3{font:800 19px/1.3 system-ui;margin:14px 0 8px;color:white}
#nrPlay small,#nrPlay label{font:800 12px/1.4 system-ui;letter-spacing:.08em;text-transform:uppercase;color:#88f9e7;display:block}
#nrPlay p{color:#d0dced;margin:9px 0 16px;font:15px/1.5 system-ui}
#nrPlay select,#nrPlay input{width:100%;box-sizing:border-box;display:block;background:#071321;color:white;border:1px solid #45627d;border-radius:8px;font:16px system-ui;padding:11px;margin:6px 0 16px;min-width:0;text-transform:none}
#nrPlay .nrBox{background:linear-gradient(120deg,#192d45,#0e1d31);border:1px solid #354e69;padding:15px;border-radius:12px;margin:12px 0;overflow-wrap:anywhere}
#nrPlay .nrGrid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:6px}
#nrPlay .nrGrid button{min-height:62px}
#nrPlay .nrHit{background:#194b45;border-color:#71f8cb;color:#adffea}
#nrPlay .nrMiss{background:#67223d;border-color:#ff719d}
#nrPlay button:disabled{cursor:default;opacity:1}
#nrPlay :focus-visible,.nrShelf a:focus-visible{outline:3px solid #ffb870;outline-offset:2px}
#nrPlay button:hover:enabled,#home .nrShelf a:hover,.nrShelf a:hover{border-color:white;filter:brightness(1.14)}
#nrPlay progress{width:100%;height:9px;accent-color:#7bffdf}
@media(max-width:660px){#home .nrShelf{grid-template-columns:1fr;gap:8px}.nrShelf>div{padding:14px}.fsStudio .nrShelf{gap:6px}.fsStudio .nrShelf a{padding:8px 4px;font-size:13px}#nrPlay .nrGrid{grid-template-columns:1fr}#nrPlay .nrGrid button{min-height:46px}}
`
 document.head.append(css)
 const home=document.querySelector('#home .arena'), actions=document.querySelector('.fsAction')
 if(home)home.insertAdjacentHTML('afterend',`<div class="nrShelf"><div><strong>NICK’S REBUILD</strong><p>Take over any of 62 franchises. Pick your core, make a deal and challenge a friend.</p><a href="${path('NBA','rebuild')}">NBA rebuild ↗</a><a href="${path('NFL','rebuild')}">NFL rebuild ↗</a></div><div><strong>SPORTS TRIVIA</strong><p>Five questions. Can you go perfect?</p><a href="${path('NBA','trivia')}">NBA trivia ↗</a><a href="${path('NFL','trivia')}">NFL trivia ↗</a></div></div>`)
 const dialog=document.createElement('dialog')
 dialog.id='nrPlay';dialog.setAttribute('aria-label',league+' games')
 dialog.innerHTML='<div class="nrTop"><small>THE FULL SCOPE / '+league+'</small><button type="button">Close ×</button></div><div class="nrBody"></div>'
 document.body.append(dialog)
 const box=dialog.lastElementChild
 dialog.querySelector('button').onclick=()=>dialog.close()
 const el=id=>box.querySelector('#nr'+id)
 function draw(html){box.innerHTML=html;dialog.scrollTop=0;const heading=box.querySelector('h2');heading.tabIndex=-1;heading.focus({preventScroll:true})}
 const enc=x=>String(x).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
 const get=k=>{try{return JSON.parse(localStorage.getItem(k))}catch{return null}}
 function save(k,v){try{localStorage.setItem(k,JSON.stringify(v));return true}catch{return false}}
 const mix=a=>{a=[...a];for(let i=a.length-1;i>0;i--){let j=Math.floor(Math.random()*(i+1));[a[j],a[i]]=[a[i],a[j]]}return a}
 const btn=(id,text,primary=false)=>'<button id="nr'+id+'" class="'+(primary?'nrPrimary':'')+'">'+text+'</button>'
 const select=(id,label,list,at=0)=>'<label>'+label+'<select id="nr'+id+'">'+list.map((v,i)=>'<option value="'+i+'" '+(at===i?'selected':'')+'>'+enc(v)+'</option>').join('')+'</select></label>'
 const teams=()=>Object.keys(fb?T:clubs).sort((a,b)=>full(a).localeCompare(full(b)))
 const full=t=>fb?T[t].name:clubs[t][0]
 const price=v=>!fb&&v===0?'$0 cap':v>0?'$'+(v/1e6).toFixed(2)+'M':'unlisted'
 const player=p=>p.n+' · '+p.pos+' · '+price(p.cost)
 function pool(){
  const codes=teams();const rows=fb?active.players.map(p=>({t:p[0],n:p[1],pos:p[2],cost:p[5]})):book.map(p=>({t:p[0],n:p[1],pos:p[2],cost:amount(p[4])}))
  return rows.filter(p=>p.n&&codes.includes(p.t)).sort((a,b)=>(b.cost||0)-(a.cost||0))
 }
 const board=()=>fb?B.map(p=>p[0]+' · '+p[1]):rankRows.map(p=>p[0])
 const goals=['Win now','Build through the draft','Cut payroll']
 const key='nr2'+league
 let plan,reference,players,prospects,all
 const clean=t=>({team:t,goal:0,core:'',moves:[],picks:[]})
 const valid=p=>p&&all.includes(p.team)&&Number.isInteger(p.goal)&&goals[p.goal]&&typeof p.core==='string'&&p.core.length<=100&&Array.isArray(p.moves)&&p.moves.length<=3&&p.moves.every(m=>Array.isArray(m)&&m.length===3&&m.every(s=>typeof s==='string'&&s.length<=100))&&Array.isArray(p.picks)&&p.picks.length<=2&&p.picks.every(s=>typeof s==='string'&&s.length<=120)
 function rebuild(shared){
  all=teams();players=pool();prospects=board();reference=null
  const fav=qs.get('team')||get('scopeFavoriteTeams')?.[league],saved=get(key)
  plan=clean(all.includes(fav)?fav:fb?'DAL':'SAS')
  if(shared){
   try{const v=JSON.parse(shared);if(valid(v)&&v.picks.length===2&&v.core){reference=v;plan=clean(v.team);return report(true)}}catch{}
  }
  setup(valid(saved)?saved:null,!!shared)
 }
 function setup(saved=null,bad=false){
  draw('<h2>Nick’s Rebuild</h2><p>Choose your franchise and protect one player. Then make up to three trades and target two rookies. Your simulator saves stay untouched.</p>'+(bad?'<p>That shared plan could not be opened. Start a new one below.</p>':'')+select('Team','Your franchise',all.map(full),all.indexOf(plan.team))+select('Goal','Your strategy',goals,plan.goal)+'<div id="nrCoreBox"></div>'+btn('Start','Open front office →',true)+(saved?btn('Resume','Resume '+enc(full(saved.team))):'')+'<p>Fan sandbox using the site’s roster snapshot. Deals do not check trade rules, cap eligibility or draft order. Nick’s personal selections will be labeled separately when published.</p>')
  let group
  function refresh(){
   group=players.filter(p=>p.t===all[+el('Team').value])
   el('CoreBox').innerHTML=select('Core','Keep at all costs',group.map(player),Math.max(0,group.findIndex(p=>p.n===plan.core)))
  }
  el('Team').onchange=()=>{reference=null;refresh()};refresh()
  el('Start').onclick=()=>{plan=clean(all[+el('Team').value]);plan.goal=+el('Goal').value;plan.core=group[+el('Core').value].n;office()}
  if(saved)el('Resume').onclick=()=>{plan=saved;reference=null;office()}
 }
 const moves=p=>p.moves.map(([out,t,inc])=>'<p>'+enc(out)+' → '+enc(t)+'<br>In return <b>'+enc(inc)+'</b></p>').join('')
 function delta(p){
  let d=0
  for(const [out,t,inc] of p.moves){
   const a=players.find(x=>x.t===p.team&&x.n===out)?.cost,b=players.find(x=>x.t===t&&x.n===inc)?.cost
   if(!([a,b].every(v=>Number.isFinite(v)&&(fb?v>0:v>=0))))return 'Unknown'
   d+=b-a
  }
  return d===0?'No change':(d>0?'+':'−')+price(Math.abs(d))
 }
 function office(){
  const stored=save(key,plan),local=players.filter(p=>p.t===plan.team&&!plan.moves.some(m=>m[0]===p.n))
  const send=local.filter(p=>p.n!==plan.core),partners=all.filter(t=>t!==plan.team)
  draw('<small>01 / Front office · '+goals[plan.goal]+'</small><h2>'+enc(full(plan.team))+'</h2><div class="nrBox"><small>Protected · '+enc(plan.core)+'</small>'+moves(plan)+'<b>Charge change · '+delta(plan)+'</b></div>'+(plan.moves.length<3?select('Out','Send',send.map(player))+select('Partner','Trade partner',partners.map(full))+'<div id="nrReceive"></div>'+btn('Swap','Make trade'):'')+(plan.moves.length?btn('Undo','Undo last trade'):'')+btn('Next','Draft targets →',true)+btn('Restart','Change team')+'<p>'+(stored?'Saved on this device.':'Device storage unavailable.')+' '+(fb?'2026 cap hits · '+enc(activeDate)+'':'2026–27 cap charges')+' only. Rookie costs and dead money excluded.</p>')
  if(el('Swap')){
   let take
   function refresh(){
    const t=partners[+el('Partner').value]
    take=players.filter(p=>p.t===t&&!plan.moves.some(m=>m[1]===t&&m[2]===p.n))
    el('Receive').innerHTML=select('In','Receive',take.map(player))
   }
   el('Partner').onchange=refresh;refresh()
   el('Swap').onclick=()=>{const p=take[+el('In').value];plan.moves.push([send[+el('Out').value].n,p.t,p.n]);office()}
  }
  if(el('Undo'))el('Undo').onclick=()=>{plan.moves.pop();office()}
  el('Next').onclick=draft;el('Restart').onclick=()=>setup(plan)
 }
 function draft(){
  draw('<small>02 / Scouting · '+enc(plan.team)+'</small><h2>Set your draft board</h2><p>Rank two distinct 2027 targets. Availability on draft night is not guaranteed.</p>'+select('Pick','First choice',prospects,Math.max(0,prospects.indexOf(plan.picks[0])))+'<div id="nrBackup"></div>'+btn('Finish','Reveal my rebuild →',true)+btn('Back','Back to trades'))
  let rest
  function refresh(){rest=prospects.filter(x=>x!==prospects[+el('Pick').value]);el('Backup').innerHTML=select('Alt','Second choice',rest,Math.max(0,rest.indexOf(plan.picks[1])))}
  el('Pick').onchange=refresh;refresh()
  el('Back').onclick=office
  el('Finish').onclick=()=>{plan.picks=[prospects[+el('Pick').value],rest[+el('Alt').value]];save(key,plan);report(false)}
 }
 function card(p,title){
  const note=p.goal===2?(delta(p)==='Unknown'?'An unlisted charge prevents a savings estimate.':delta(p).startsWith('−')?'You reduced listed charges before rookie costs.':'Try sending a larger charge than you take back.'):p.goal===1?'Draft priority · '+enc(p.picks[0])+' ahead of '+enc(p.picks[1]):'Veteran plan · '+(p.moves.length?'Added '+enc(p.moves.map(m=>m[2]).join(', ')):'Kept the current core intact')
  return '<div class="nrBox"><small>'+title+' · '+goals[p.goal]+'</small><h3>Built around '+enc(p.core)+'</h3>'+(moves(p)||'<p>Kept the roster together</p>')+'<b>Charge change · '+delta(p)+'</b><p>1. '+enc(p.picks[0])+'<br>2. '+enc(p.picks[1])+'</p>'+note+'</div>'
 }
 function report(shared){
  const p=shared?reference:plan
  draw('<small>Nick’s Rebuild / '+league+'</small><h2>'+enc(full(p.team))+'</h2>'+(shared?'':card(plan,'Your plan'))+(reference?card(reference,'Shared fan plan'):'')+'<p>Hypothetical deals. Charge changes use local roster data. Shared plans are fan submissions, not verified picks from Nick.</p>'+(shared?btn('Challenge','Try this franchise →',true):btn('Copy','Copy challenge link',true)+btn('Edit','Edit plan'))+btn('New','Pick another team')+'<div id="nrMsg" role="status"></div>')
  if(shared)el('Challenge').onclick=()=>setup()
  else{
   el('Edit').onclick=office
   el('Copy').onclick=async()=>{
    const u=new URL(path(league,'rebuild'),location.href);u.searchParams.set('plan',JSON.stringify(plan))
    try{await navigator.clipboard.writeText(u.href);el('Msg').textContent='Copied. Send the link to challenge a friend.'}catch{el('Msg').innerHTML='<input aria-label="Copy challenge link" readonly>';el('Msg').firstChild.value=u.href;el('Msg').firstChild.select()}
   }
  }
  el('New').onclick=()=>{reference=null;setup(get(key))}
 }

 const trivia=fb?[
 ['How many points does a touchdown score before the try?','6','7','8','3'],
 ['A team trails by eight and scores a touchdown. Which try ties it?','Two-point conversion','Extra-point kick','Field goal','Punt'],
 ['How many yards separate the two goal lines?','100','120','90','110'],
 ['What does a defense score when it tackles a runner in his own end zone after he carried the ball back there?','Safety','Touchback','Field goal','Fair catch'],
 ['Which position usually snaps the ball?','Center','Quarterback','Tight end','Left tackle'],
 ['Which division includes Dallas and Philadelphia?','NFC East','AFC East','NFC North','AFC South'],
 ['Which team plays its home games at Lambeau Field?','Green Bay Packers','Minnesota Vikings','Chicago Bears','Detroit Lions'],
 ['Which franchise completed a perfect 1972 season?','Miami Dolphins','Dallas Cowboys','Pittsburgh Steelers','Las Vegas Raiders'],
 ['Which trophy goes to the Super Bowl champions?','Vince Lombardi Trophy','Larry O’Brien Trophy','Stanley Cup','Heisman Trophy'],
 ['What is an interception returned for a touchdown called?','Pick six','Sack','Bootleg','Onside kick'],
 ['Two touchdowns, two successful extra-point kicks and a field goal add up to what?','17','15','18','16'],
 ['Which franchise drafted Tom Brady in 2000?','New England Patriots','Tampa Bay Buccaneers','San Francisco 49ers','New York Jets']
 ]:[
 ['How many minutes are in a regulation NBA quarter?','12','10','15','8'],
 ['How long is each NBA overtime period?','5 minutes','3 minutes','4 minutes','10 minutes'],
 ['A shooter has a toe on the three-point line at takeoff and makes the shot. How many points?','2','3','1','0'],
 ['How many points is a made free throw worth?','1','2','3','0'],
 ['Which team drafted Tim Duncan in 1997?','San Antonio Spurs','Boston Celtics','Miami Heat','Denver Nuggets'],
 ['Who scored 100 points in a single NBA game in 1962?','Wilt Chamberlain','Bill Russell','Jerry West','Oscar Robertson'],
 ['Which team won the 2019 NBA championship?','Toronto Raptors','Golden State Warriors','Milwaukee Bucks','Cleveland Cavaliers'],
 ['Which franchise won six championships in the 1990s?','Chicago Bulls','Houston Rockets','Detroit Pistons','Los Angeles Lakers'],
 ['Which franchise retired Dirk Nowitzki’s No. 41?','Dallas Mavericks','San Antonio Spurs','Phoenix Suns','Denver Nuggets'],
 ['Which stat line is a triple-double in points, rebounds and assists?','10 / 12 / 10','30 / 9 / 11','20 / 15 / 8','9 / 10 / 10'],
 ['Four made threes, three made twos and two made free throws add up to what?','20','18','21','22'],
 ['Which trophy goes to the NBA champions?','Larry O’Brien Trophy','Vince Lombardi Trophy','Stanley Cup','Heisman Trophy']
 ]
 function quiz(){
  const codes=teams(),rows=pool(),stars=codes.map(t=>rows.find(p=>p.t===t&&p.cost>0&&rows.filter(r=>r.n===p.n).length===1)).filter(Boolean)
  const extra=mix(stars).slice(0,2).map(p=>['Which team lists '+p.n+' in the '+(fb?activeDate:'2026–27')+' site roster?',full(p.t),...mix(codes.filter(t=>t!==p.t)).slice(0,3).map(full)])
  const round=mix([...mix(trivia).slice(0,5-extra.length),...extra]),answers=[]
  let score=0
  function ask(i){
   const [question,correct,...others]=round[i],options=mix([correct,...others])
   draw('<small>Question '+(i+1)+' / 5 · '+score+' correct</small><h2>'+league+' trivia</h2><progress max="5" value="'+i+'"></progress><h3>'+enc(question)+'</h3><div class="nrGrid">'+options.map((v,j)=>btn('A'+j,enc(v))).join('')+'</div><div id="nrAnswer" role="status"></div>')
   options.forEach((v,j)=>el('A'+j).onclick=()=>{
    const hit=v===correct
    if(hit)score++
    answers.push([question,correct,v])
    options.forEach((o,k)=>{const b=el('A'+k);b.disabled=true;b.className=o===correct?'nrHit':j===k?'nrMiss':''})
    box.querySelector('progress').value=i+1
    el('Answer').innerHTML='<p>'+(hit?'Correct!':'Answer · '+enc(correct))+' · '+score+' / '+(i+1)+'</p>'+btn('Next',i===4?'See results':'Next question →',true)
    el('Next').onclick=()=>i===4?finish():ask(i+1)
    el('Next').focus()
   })
  }
  function finish(){
   const k='nrBest'+league,best=Math.max(score,Number(get(k))||0),saved=save(k,best)
   draw('<small>'+league+' trivia'+(saved?' · Device best '+best+'/5':'')+'</small><h2>'+score+' / 5 · '+(score===5?'Perfect round!':score>=3?'Strong finish':'Back to practice')+'</h2>'+btn('Again','Play again',true)+btn('Build','Nick’s Rebuild')+answers.map(([q,a,v])=>'<div class="nrBox"><small>'+(a===v?'Correct':'Missed')+'</small>'+enc(q)+'<br><b>'+enc(a)+'</b>'+(a===v?'':'<br>Your pick · '+enc(v))+'</div>').join(''))
   el('Again').onclick=quiz;el('Build').onclick=()=>rebuild()
  }
  ask(0)
 }
 function launch(mode,shared){
  if(!dialog.open)dialog.showModal()
  if(mode==='trivia')quiz();else rebuild(shared)
 }
 if(actions){
  const bar=document.createElement('div');bar.className='nrShelf'
  for(const mode of ['rebuild','trivia']){
   const a=document.createElement('a');a.href=path(league,mode);a.textContent=mode==='trivia'?league+' trivia':'Nick’s Rebuild'
   a.onclick=e=>{if(!e.ctrlKey&&!e.metaKey&&!e.shiftKey){e.preventDefault();launch(mode)}}
   bar.append(a)
  }
  actions.after(bar)
 }
 const mode=qs.get('play')
 if(['trivia','rebuild'].includes(mode)){
  document.querySelector('#scopePopup[open]')?.close()
  launch(mode,qs.get('plan'))
  dialog.addEventListener('close',()=>{
   const u=new URL(location.href);u.searchParams.delete('play');u.searchParams.delete('plan');u.searchParams.delete('team')
   history.replaceState(history.state,'',u)
  },{once:true})
 }
})()
