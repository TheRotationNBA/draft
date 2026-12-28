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
 g.innerHTML=games.map(r=>'<div class="boxPair"><button data-game="'+r.id+'" class="'+(live(r)?'fsHot':'')+'"><small>'+r.s+' · '+h(label(r))+'</small>'+[r.a,r.b].map((k,i)=>'<b>'+icon(r.s,k)+h(k)+'<i>'+(r.phase==='pre'?r.mine===k?'✓':'':h(i?r.sb:r.sa))+'</i></b>').join('')+'</button>'+boxLink(r)+'</div>').join('')||'No recent scores or upcoming games available.'
 g.scrollLeft=x;g.querySelectorAll('[data-game]').forEach(b=>b.onclick=()=>open('Games',row.dataset.sport,b.dataset.game))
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
const boxDialog=document.createElement('dialog')
boxDialog.id='scopeBox';boxDialog.setAttribute('aria-label','Game box score')
document.body.append(boxDialog)
const boxCSS=document.createElement('style')
boxCSS.textContent=`
.fsGames .boxPair{display:flex;flex-direction:column;gap:3px;scroll-snap-align:start}
.fsGames .boxPair>button:first-child{flex:1}
.fsGames .boxPair .seeBox,#arenaModal .seeBox{color:#81ffdf;background:#102b39;border:1px solid #377774;font:800 13px system-ui;min-height:35px;text-align:center;border-radius:8px;cursor:pointer}
#arenaModal .seeBox{padding:8px 14px;margin:4px}
.fsGames .boxPair .seeBox:hover,#arenaModal .seeBox:hover{background:#184858}
#scopeBox{width:min(960px,96vw);max-width:96vw;max-height:91dvh;box-sizing:border-box;padding:0;margin:auto;border:1px solid #51889f;border-radius:15px;background:#091427;color:#f2f8ff;font:15px/1.45 system-ui;overscroll-behavior:contain;overflow:auto}
#scopeBox::backdrop{background:#030b18d9;backdrop-filter:blur(6px)}
#scopeBox .bxHead{position:sticky;top:0;z-index:4;display:flex;align-items:center;justify-content:space-between;gap:4px;background:linear-gradient(105deg,#172846,#103f4a);padding:10px 12px}
#scopeBox .bxHead strong{font-size:clamp(14px,2vw,20px)}
#scopeBox button{background:#112a41;color:white;border:1px solid #567189;padding:10px;border-radius:8px;font:700 14px system-ui;cursor:pointer}
#scopeBox button[aria-pressed=true]{background:#85f5df;color:#062539}
#scopeBox .bxMain{padding:12px}
#scopeBox .bxTabs{display:flex;gap:5px;margin:12px 0}
#scopeBox .bxTabs button{flex:1}
#scopeBox .bxGrid{overflow-x:auto;border-radius:9px;border:1px solid #344960;max-width:100%;margin:9px 0 15px}
#scopeBox table{border-collapse:separate;border-spacing:0;width:100%;font:14px system-ui;font-variant-numeric:tabular-nums;color:#edf5ff}
#scopeBox :is(th,td){text-align:right;white-space:nowrap;padding:9px;border:0;border-bottom:1px solid #24354e;background:#0d1d30}
#scopeBox tr:nth-child(even) :is(td,th){background:#112640}
#scopeBox tr>:first-child{position:sticky;left:0;text-align:left;max-width:40vw;white-space:normal;min-width:95px;overflow-wrap:anywhere;box-shadow:2px 0 #314258}
#scopeBox thead th{color:#8cfbe3;background:#16344a}
#scopeBox h3{font:800 16px system-ui;color:#ffb78f;text-transform:capitalize;margin:12px 0 5px}
#scopeBox small{display:block;font:13px/1.5 system-ui;color:#c6d5e6}
#scopeBox a{color:#85f5df}
#scopeBox .bxStatus{color:#93ffe6;font-weight:800}
`
document.head.append(boxCSS)
const boxLink=g=>g.phase==='pre'?'':'<button class="seeBox" data-box="'+h(g.id)+'" aria-label="Box score '+h(g.a)+' at '+h(g.b)+'">Box score ↗</button>'
let bxTimer,bxRequest,bxVersion=0
function stopBox(){clearInterval(bxTimer);bxRequest?.abort();bxVersion++}
boxDialog.addEventListener('close',stopBox)
function showBox(g){
 if(!g||!/^\d+$/.test(g.id)||!['NBA','NFL'].includes(g.s))return
 stopBox()
 const version=bxVersion,league=g.s.toLowerCase(),url='https://site.api.espn.com/apis/site/v2/sports/'+(league==='nba'?'basketball/nba':'football/nfl')+'/summary?event='+g.id
 boxDialog.innerHTML='<div class="bxHead"><strong>'+g.s+' · '+h(g.a)+' at '+h(g.b)+'</strong><button id="bxRefresh">Refresh</button><button id="bxExit">Close ×</button></div><div class="bxMain"><div class="bxStatus" id="bxState" role="status">Loading game…</div><small id="bxTime"></small><div id="bxLine"></div><div class="bxTabs" id="bxTabs"></div><div id="bxData"></div><small>ESPN · Stats can lag the broadcast. A dash means no figure was reported. Swipe tables for more columns.</small><a rel="noopener" target="_blank" href="https://www.espn.com/'+league+'/boxscore/_/gameId/'+g.id+'">Full box score on ESPN ↗</a></div>'
 boxDialog.showModal();boxDialog.scrollTop=0
 $('bxExit').onclick=()=>boxDialog.close()
 let data,sides,selected='teams',loading=false
 const val=x=>x==null||x===''?'—':h(x)
 function grid(title,cols,rows){
  if(!rows.length)return ''
  return '<div class="bxGrid" tabindex="0"><table aria-label="'+h(title)+'"><thead><tr>'+cols.map(c=>'<th scope="col">'+val(c)+'</th>').join('')+'</tr></thead><tbody>'+rows.map(r=>'<tr><th scope="row">'+val(r[0])+'</th>'+cols.slice(1).map((_,i)=>'<td>'+val(r[i+1])+'</td>').join('')+'</tr>').join('')+'</tbody></table></div>'
 }
 function paintStats(){
  const host=$('bxData'),offsets=Array.from(host.querySelectorAll('.bxGrid'),x=>x.scrollLeft)
  for(const b of $('bxTabs').children)b.setAttribute('aria-pressed',String(b.dataset.side===selected))
  const stats=data.boxscore||{}
  let html=''
  if(selected==='teams'){
   const pairs=sides.map(s=>stats.teams?.find(t=>String(t.team.id)===String(s.team.id))?.statistics||[])
   const names=new Map(pairs.flat().map(x=>[x.name,x.label||x.name]))
   html=grid('Team totals',['Team totals',...sides.map(x=>x.team.abbreviation)],Array.from(names,([k,label])=>[label,...pairs.map(list=>list.find(z=>z.name===k)?.displayValue)]))
  }else{
   const groups=stats.players?.find(t=>String(t.team.id)===selected)?.statistics||[]
   for(const group of groups){
    const rows=(group.athletes||[]).filter(x=>x.stats?.length).map(x=>[x.athlete?.displayName||x.athlete?.shortName,...x.stats])
    if(!rows.length)continue
    const name=group.text||group.name||'Player stats'
    if(group.totals?.length)rows.push(['Total',...group.totals])
    html+='<h3>'+h(name)+'</h3>'+grid(name,['Player',...(group.labels||group.keys||[])],rows)
   }
  }
  host.innerHTML=html||'<p>These stats have not been reported yet. Try Refresh or open ESPN below.</p>'
  host.querySelectorAll('.bxGrid').forEach((x,i)=>x.scrollLeft=offsets[i]||0)
 }
 async function refresh(){
  if(loading||version!==bxVersion||!boxDialog.open)return
  loading=true;$('bxRefresh').disabled=true
  const ctrl=bxRequest=new AbortController(),timer=setTimeout(()=>ctrl.abort(),12000)
  try{
   const response=await fetch(url,{signal:ctrl.signal,cache:'no-store',credentials:'omit'})
   if(!response.ok)throw Error()
   const d=await response.json(),c=d.header?.competitions?.[0]
   if(version!==bxVersion||!boxDialog.open)return
   if(String(d.header?.id)!==String(g.id)||c?.competitors?.length!==2)throw Error()
   data=d;sides=c.competitors.slice().sort((a,b)=>Number(a.homeAway==='home')-Number(b.homeAway==='home'))
   const n=Math.max(4,...sides.map(x=>x.linescores?.length||0)),q=Array.from({length:n},(_,i)=>i<4?'Q'+(i+1):i===4?'OT':'OT'+(i-3))
   $('bxLine').innerHTML=grid('Score by quarter',['Team','Total',...q],sides.map(x=>[x.team.abbreviation,x.score,...q.map((_,i)=>x.linescores?.[i]?.displayValue)]))
   const status=c.status?.type||{}
   $('bxState').textContent=(status.shortDetail||status.description||'Game status unavailable')+' · '+sides.map(x=>x.team.abbreviation+' '+(x.score??'—')).join(' / ')
   $('bxTime').textContent='Checked '+new Date().toLocaleTimeString()+(status.completed?'':' · Checks every 30 seconds while open')
   if(!$('bxTabs').children.length){
    for(const [id,text] of [['teams','Teams'],...sides.map(x=>[String(x.team.id),x.team.abbreviation+' players'])]){
     const b=document.createElement('button');b.dataset.side=id;b.textContent=text;b.onclick=()=>{selected=id;paintStats()};$('bxTabs').append(b)
    }
   }
   paintStats()
   if(status.completed)clearInterval(bxTimer)
  }catch{
   if(version===bxVersion&&boxDialog.open)$('bxState').textContent=data?'Refresh failed · Showing earlier figures':'Stats unavailable · Retry or open ESPN below'
  }finally{clearTimeout(timer);loading=false;if(version===bxVersion)$('bxRefresh').disabled=false}
 }
 $('bxRefresh').onclick=refresh
 bxTimer=setInterval(()=>{if(!document.hidden)refresh()},30000);refresh()
}
document.addEventListener('click',e=>{
 const b=e.target.closest('button[data-box]')
 if(b)showBox(cache?.games?.find(x=>String(x.id)===b.dataset.box))
})

function gamesView(box){
 const games=sorted(scope)
 box.innerHTML='<p>Pick a winner before the scheduled start. Your first pick is final. Results exclude ties. Scores may lag the broadcast.</p>'+games.sort((a,b)=>Number(b.id===openGame)-Number(a.id===openGame)).map(g=>{
 const can=g.phase==='pre'&&!g.mine&&Date.now()<Date.parse(g.tip)
 return '<article><small>'+g.s+' · '+h(label(g))+'</small><h3>'+h(g.a)+' '+(g.phase==='pre'?'':g.sa)+' at '+h(g.b)+' '+(g.phase==='pre'?'':g.sb)+'</h3>'+(can?[g.a,g.b].map(k=>'<button data-vote="'+h(k)+'" data-id="'+g.id+'">Pick '+h(k)+'</button> ').join(''):(g.mine?'Your pick · '+h(g.mine):'Picks closed'))+boxLink(g)+' <a target="_blank" rel="noopener" href="https://www.espn.com/'+g.s.toLowerCase()+'/game/_/gameId/'+g.id+'">Game details ↗</a><p>Updated '+new Date(g.checked).toLocaleTimeString()+'</p></article>'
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
 routes.push(['FILM','End Credit Takes · Movie trivia',nfl+'?movies=1#home'])
 routes.unshift(['NBA','Nick’s Rebuild',nba+'&play=rebuild'],['NFL','Nick’s Rebuild',nfl+'?play=rebuild'],['NBA','Sports trivia',nba+'&play=trivia'],['NFL','Sports trivia',nfl+'?play=trivia'])
 
 function render(){
  results.replaceChildren()
  const issues=Array.from(document.querySelectorAll('#home .shelf a'),tile=>['READ','The Rotation · '+tile.textContent.trim().replace(/\s+/g,' '),tile.href])
  for(const [sport,name,url] of [...routes,...issues]){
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
#home .nrShelf,.fsStudio .nrShelf{grid-template-columns:repeat(2,minmax(0,1fr));gap:10px;margin:6px auto 12px}
#home .nrShelf>div,.fsStudio .nrShelf a{--ink:#ffb580;position:relative;isolation:isolate;overflow:hidden;background:linear-gradient(110deg,#39152e,#842044 76%,#c74e46);border:1px solid #ff996e;border-radius:13px;padding:14px 18px;box-shadow:inset 0 1px #fff2,0 6px 18px #0003}
#home .nrShelf>div+div,.fsStudio .nrShelf a+a{--ink:#7effee;background:linear-gradient(115deg,#10224f,#174985 74%,#098e98);border-color:#59f6ef}
#home .nrShelf>div:after,.fsStudio .nrShelf a:after{content:"";position:absolute;inset:0;pointer-events:none;z-index:-1;background:repeating-linear-gradient(-56deg,#ffffff1a 0 2px,transparent 2px 12px);mask-image:linear-gradient(90deg,transparent 28%,black)}
#home .nrShelf>div+div:after,.fsStudio .nrShelf a+a:after{background:radial-gradient(circle,#b6fffd50 1px,transparent 2px) 0 0/11px 11px}
#home .nrShelf svg,.fsStudio .nrShelf svg{color:var(--ink);width:74px;height:74px;position:absolute;right:6%;top:50%;transform:translateY(-50%) rotate(9deg);z-index:-1}
#home .nrShelf strong{font:italic 950 clamp(20px,2vw,30px)/1.05 system-ui;letter-spacing:-.045em;margin:0 0 8px}
#home .nrShelf small{display:block;color:var(--ink);font:800 11px/1.5 system-ui;letter-spacing:.13em;margin-bottom:3px}
#home .nrShelf a,#home .nrShelf a:first-of-type,#home .nrShelf>div:first-child a:first-of-type{background:#080f23ce;border:1px solid var(--ink);color:white;min-height:42px;padding:8px 16px;margin:0 5px 0 0;font-size:14px}
#home .nrShelf a:hover,#home .nrShelf a:focus-visible{background:var(--ink);color:#071526}
.fsStudio .nrShelf a,.fsStudio .nrShelf a:first-of-type{font:italic 900 17px system-ui;color:white;padding:10px 8px;justify-content:center;gap:10px}
.fsStudio .nrShelf svg{width:26px;height:26px;position:static;transform:none}
#home .wire{margin-bottom:10px}
#home .scopeFantasy{background:linear-gradient(110deg,#0d2c2c,#115141);border:1px solid #65f8b7}
#home .read{background:linear-gradient(110deg,#2e194b,#632780);border:1px solid #e09dff}
#nrPlay[data-mode=rebuild] .nrTop{background:linear-gradient(110deg,#451333,#992e43)}
#nrPlay[data-mode=rebuild] .nrTop small{color:#fff2d3}
#nrPlay[data-mode=trivia] .nrTop{background:linear-gradient(110deg,#0b2446,#154780)}
#nrPlay[data-mode=trivia] .nrBody{border-top:3px solid var(--nrTint);background:radial-gradient(ellipse at top right,#1e447d66,transparent 60%)}
#nrPlay[data-mode=trivia] h2{color:var(--nrTint);margin:8px 0 0}
#nrPlay[data-mode=trivia] progress{accent-color:var(--nrTint)}
#nrPlay .nrGrid button{justify-content:flex-start;text-align:left;font-size:16px;gap:10px}
#nrPlay .nrGrid button:before{content:attr(data-key);font:800 13px monospace;border:1px solid var(--nrTint);color:var(--nrTint);border-radius:6px;padding:4px 7px}
#nrPlay .nrGrid .nrHit{background:#10543e}
#nrPlay .nrGrid .nrMiss{background:#792744}
@media(max-width:850px){#home .nrShelf svg{width:50px;height:50px;opacity:.6}}
@media(max-width:660px){
#home .nrShelf,.fsStudio .nrShelf{gap:6px;margin:4px auto 9px}
#home .nrShelf>div{padding:10px 7px;display:grid;grid-template-columns:1fr 1fr;gap:5px}
#home .nrShelf strong,#home .nrShelf small{grid-column:1/-1;margin:0;letter-spacing:-.045em}
#home .nrShelf strong{font-size:clamp(13px,4.2vw,22px);margin-bottom:4px}
#home .nrShelf small{font-size:10px;letter-spacing:.03em}
#home .nrShelf svg{width:44px;height:44px;opacity:.22;top:24%}
#home .nrShelf a,#home .nrShelf a:first-of-type,#home .nrShelf>div:first-child a:first-of-type{padding:7px 0;font-size:13px;margin:0}
.fsStudio .nrShelf a,.fsStudio .nrShelf a:first-of-type{font-size:clamp(12px,3.45vw,16px);gap:5px}
.fsStudio .nrShelf svg{width:19px;height:19px}
#nrPlay[data-mode=trivia] .nrBody{padding:12px}
#nrPlay[data-mode=trivia] h2{font-size:24px}
#nrPlay[data-mode=trivia] h3{font-size:17px;margin:8px 0}
#nrPlay .nrGrid button{margin:0;padding:8px 10px;min-height:44px}
#nrPlay #nrAnswer p{margin:8px 0}
}
#nrPlay h2[tabindex="-1"]:focus{outline:0}
#nrPlay[data-mode=trivia] h2{margin-bottom:6px}
`
 document.head.append(css)
 const home=document.querySelector('#home .arena'), actions=document.querySelector('.fsAction')
 const mark=n=>'<svg viewBox="0 0 48 48" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="3" stroke-linejoin="round" stroke-linecap="round"><path d="'+(n?'M28 3 8 27h14l-3 18 21-26H26z':'M24 4 3 15l21 11 21-11zM4 24l20 11 20-11M4 33l20 11 20-11')+'"/></svg>'
 const top=document.querySelector('#home .scopeTop')
 if(top)top.insertAdjacentHTML('afterend','<div class="nrShelf">'+['rebuild','trivia'].map((m,i)=>'<div>'+mark(i)+'<small>'+(i?'5 per round':'62 franchises')+'</small><strong>'+(i?'SPORTS TRIVIA':'NICK’S REBUILD')+'</strong>'+['NBA','NFL'].map(l=>'<a aria-label="'+l+' '+m+'" href="'+path(l,m)+'">'+l+' ↗</a>').join('')+'</div>').join('')+'</div>')
 const dialog=document.createElement('dialog')
 dialog.style.setProperty('--nrTint',fb?'#72ffdf':'#ffb37b');dialog.id='nrPlay';dialog.setAttribute('aria-label',league+' games')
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
  dialog.dataset.mode='rebuild'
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
 // Historical facts from nflverse/nfldata (games and draft_picks), FiveThirtyEight nba-elo/nbaallelo and tirdod/NBA-Draft-Pick-Value draftHistory.
 const historyData=[[[[2012,40,"Will Barton","Trail Blazers"],[2012,34,"Jae Crowder","Cavaliers"],[2003,16,"Troy Bell","Celtics"],[2011,41,"Darius Morris","Lakers"],[2010,5,"DeMarcus Cousins","Kings"],[2010,2,"Evan Turner","76ers"],[2004,34,"Donta Smith","Hawks"],[2007,27,"Arron Afflalo","Pistons"],[2009,27,"DeMarre Carroll","Grizzlies"],[2003,44,"Malick Badiane","Rockets"],[2010,1,"John Wall","Wizards"],[2004,4,"Shaun Livingston","Clippers"],[2005,6,"Martell Webster","Trail Blazers"],[2007,6,"Yi Jianlian","Bucks"],[2010,33,"Hassan Whiteside","Kings"],[2008,1,"Derrick Rose","Bulls"],[2008,12,"Jason Thompson","Kings"],[2006,39,"David Noel","Bucks"],[2015,3,"Jahlil Okafor","76ers"],[2004,33,"Lionel Chalmers","Clippers"],[2015,13,"Devin Booker","Suns"],[2001,42,"Eric Chenowith","Knicks"],[2014,35,"Jarnell Stokes","Jazz"],[2010,17,"Kevin Seraphin","Bulls"],[2004,25,"Tony Allen","Celtics"],[2010,36,"Terrico White","Pistons"],[2006,40,"Denham Brown","SuperSonics"],[2003,34,"Sofoklis Schortsanitis","Clippers"],[2004,42,"Viktor Sanikidze","Hawks"],[2016,11,"Domantas Sabonis","Thunder"],[2011,42,"Davis Bertans","Pacers"],[2005,42,"Chris Taft","Warriors"],[2008,8,"Joe Alexander","Bucks"],[2010,11,"Cole Aldrich","Hornets"],[2009,28,"Wayne Ellington","Timberwolves"],[2013,33,"Carrick Felix","Cavaliers"],[2016,40,"Diamond Stone","Pelicans"],[2009,42,"Patrick Beverley","Lakers"],[2012,9,"Andre Drummond","Pistons"],[2010,42,"DaSean Butler","Heat"],[2006,23,"Josh Boone","Nets"],[2005,14,"Rashad McCants","Timberwolves"],[2015,24,"Tyus Jones","Cavaliers"],[2007,28,"Tiago Splitter","Spurs"],[2003,36,"Mario Austin","Bulls"],[2004,15,"Al Jefferson","Celtics"],[2004,23,"Sergei Monia","Trail Blazers"],[2002,13,"Marcus Haislip","Bucks"],[2010,27,"Jordan Crawford","Nets"],[2007,43,"Adam Haluska","Hornets"],[2008,37,"Luc Mbah a Moute","Bucks"],[2015,23,"Rondae Hollis-Jefferson","Trail Blazers"],[2005,7,"Charlie Villanueva","Raptors"],[2013,27,"Rudy Gobert","Nuggets"],[2015,44,"Andrew Harrison","Suns"],[2006,34,"Paul Davis","Clippers"],[2005,30,"David Lee","Knicks"],[2005,39,"Von Wafer","Lakers"],[2004,45,"Bernard Robinson","Bobcats"],[2008,17,"Roy Hibbert","Raptors"],[2008,26,"George Hill","Spurs"],[2004,12,"Robert Swift","SuperSonics"],[2001,18,"Jason Collins","Rockets"],[2013,44,"Mike Muscala","Mavericks"],[2005,24,"Luther Head","Rockets"],[2015,14,"Cameron Payne","Thunder"],[2015,12,"Trey Lyles","Jazz"],[2002,1,"Yao Ming","Rockets"],[2012,44,"Kim English","Pistons"],[2008,3,"O.J. Mayo","Timberwolves"],[2013,15,"Giannis Antetokounmpo","Bucks"],[2013,36,"Ray McCallum","Kings"],[2007,44,"Reyshawn Terry","Magic"],[2007,26,"Aaron Brooks","Rockets"],[2005,5,"Raymond Felton","Bobcats"],[2003,8,"T.J. Ford","Bucks"],[2010,25,"Dominique Jones","Grizzlies"],[2009,24,"Byron Mullens","Mavericks"],[2011,8,"Brandon Knight","Pistons"],[2015,2,"DAngelo Russell","Lakers"],[2002,24,"Nenad Krstic","Nets"],[2016,1,"Ben Simmons","76ers"],[2007,36,"Jermareo Davidson","Warriors"],[2006,15,"Cedric Simmons","Hornets"],[2013,23,"Solomon Hill","Pacers"],[2016,19,"Malik Beasley","Nuggets"],[2001,30,"Gilbert Arenas","Warriors"],[2016,44,"Isaia Cordinier","Hawks"],[2012,14,"John Henson","Bucks"],[2001,10,"Joe Johnson","Celtics"],[2008,14,"Anthony Randolph","Warriors"],[2011,44,"Charles Jenkins","Warriors"],[2014,44,"Markel Brown","Timberwolves"],[2004,5,"Devin Harris","Wizards"],[2009,29,"Toney Douglas","Lakers"],[2010,18,"Eric Bledsoe","Thunder"],[2012,33,"Bernard James","Cavaliers"],[2009,18,"Ty Lawson","Timberwolves"],[2004,39,"Albert Miralles","Raptors"],[2010,19,"Avery Bradley","Celtics"],[2016,14,"Denzel Valentine","Bulls"],[2009,3,"James Harden","Thunder"],[2012,45,"Justin Hamilton","76ers"],[2013,24,"Tim Hardaway Jr.","Knicks"],[2001,3,"Pau Gasol","Hawks"],[2005,34,"CJ Miles","Jazz"],[2009,37,"DeJuan Blair","Spurs"],[2014,41,"Nikola Jokic","Nuggets"],[2008,27,"Darrell Arthur","Hornets"],[2009,12,"Gerald Henderson","Bobcats"],[2002,7,"Nene","Knicks"],[2016,5,"Kris Dunn","Timberwolves"],[2013,43,"Ricky Ledo","Bucks"],[2008,18,"JaVale McGee","Wizards"],[2012,16,"Royce White","Rockets"],[2010,39,"Landry Fields","Knicks"],[2004,31,"Jackson Vroman","Bulls"],[2004,30,"Anderson Varejao","Magic"],[2005,45,"Lou Williams","76ers"],[2016,43,"Zhou Qi","Rockets"],[2007,31,"Carl Landry","SuperSonics"],[2005,23,"Francisco Garcia","Kings"],[2009,6,"Jonny Flynn","Timberwolves"],[2010,15,"Larry Sanders","Bucks"],[2002,18,"Curtis Borchardt","Magic"],[2013,38,"Nate Wolters","Wizards"],[2008,22,"Courtney Lee","Magic"],[2006,24,"Kyle Lowry","Grizzlies"],[2013,41,"Jamaal Franklin","Grizzlies"],[2007,23,"Wilson Chandler","Knicks"],[2006,2,"LaMarcus Aldridge","Bulls"],[2008,40,"Chris Douglas-Roberts","Nets"],[2002,45,"Matt Barnes","Grizzlies"],[2004,27,"Sasha Vujacic","Lakers"],[2012,38,"Quincy Miller","Nuggets"],[2002,38,"Rod Grizzard","Wizards"],[2001,20,"Brendan Haywood","Cavaliers"],[2014,29,"Josh Huestis","Thunder"],[2003,23,"Travis Outlaw","Trail Blazers"],[2006,27,"Sergio Rodriguez","Suns"],[2010,3,"Derrick Favors","Nets"],[2006,21,"Rajon Rondo","Suns"],[2002,40,"Mario Kasun","Clippers"],[2014,14,"T.J. Warren","Suns"],[2015,42,"Olivier Hanlan","Jazz"],[2015,37,"Richaun Holmes","76ers"],[2009,44,"Chase Budinger","Pistons"],[2006,44,"Lior Eliyahu","Magic"],[2011,27,"JaJuan Johnson","Nets"],[2004,26,"Kevin Martin","Kings"],[2009,34,"Sergio Llull","Nuggets"],[2007,45,"Jared Jordan","Clippers"],[2012,29,"Marquis Teague","Bulls"],[2009,19,"Jeff Teague","Hawks"],[2009,15,"Austin Daye","Pistons"],[2003,20,"Dahntay Jones","Celtics"],[2016,30,"Damian Jones","Warriors"],[2013,7,"Ben McLemore","Kings"],[2007,1,"Greg Oden","Trail Blazers"],[2007,30,"Petteri Koponen","76ers"],[2014,30,"Kyle Anderson","Spurs"],[2011,26,"Jordan Hamilton","Mavericks"],[2004,17,"Josh Smith","Hawks"],[2006,1,"Andrea Bargnani","Raptors"],[2001,14,"Troy Murphy","Warriors"],[2006,37,"Bobby Jones","Timberwolves"],[2001,37,"Mehmet Okur","Pistons"],[2003,28,"Leandro Barbosa","Spurs"],[2005,31,"Salim Stoudamire","Hawks"],[2003,32,"Luke Walton","Lakers"],[2008,45,"Goran Dragic","Spurs"],[2011,20,"Donatas Motiejunas","Timberwolves"],[2004,22,"Viktor Khryapa","Nets"],[2012,10,"Austin Rivers","Hornets"],[2008,32,"Walter Sharpe","Thunder"],[2012,23,"John Jenkins","Hawks"],[2003,26,"Ndudi Ebi","Timberwolves"],[2008,30,"J.R. Giddens","Celtics"],[2015,29,"Chris McCullough","Nets"],[2008,38,"Kyle Weaver","Bobcats"],[2013,5,"Alex Len","Suns"],[2012,36,"Orlando Johnson","Kings"],[2012,15,"Maurice Harkless","76ers"],[2002,22,"Casey Jacobsen","Suns"],[2008,33,"Joey Dorsey","Trail Blazers"],[2014,8,"Nik Stauskas","Kings"],[2003,42,"Zaza Pachulia","Magic"],[2003,27,"Kendrick Perkins","Grizzlies"],[2009,11,"Terrence Williams","Nets"],[2003,5,"Dwyane Wade","Heat"],[2015,25,"Jarell Martin","Grizzlies"],[2001,40,"Jamison Brewer","Pacers"],[2003,18,"David West","Hornets"],[2002,17,"Juan Dixon","Wizards"],[2008,42,"Sean Singletary","Kings"],[2007,7,"Corey Brewer","Timberwolves"],[2016,6,"Buddy Hield","Pelicans"],[2002,35,"Milos Vujanic","Knicks"],[2007,15,"Rodney Stuckey","Pistons"],[2009,23,"Omri Casspi","Kings"],[2002,15,"Bostjan Nachbar","Rockets"],[2013,32,"Alex Abrines","Thunder"],[2010,41,"Jarvis Varnado","Heat"],[2011,16,"Nikola Vucevic","76ers"],[2011,11,"Klay Thompson","Warriors"],[2014,2,"Jabari Parker","Bucks"],[2005,11,"Fran Vazquez","Magic"],[2014,38,"Spencer Dinwiddie","Pistons"],[2005,37,"Ronny Turiaf","Lakers"],[2007,42,"Derrick Byars","Trail Blazers"],[2004,43,"Trevor Ariza","Knicks"],[2015,9,"Frank Kaminsky","Hornets"],[2010,6,"Ekpe Udoh","Warriors"],[2013,11,"Michael Carter-Williams","76ers"],[2013,9,"Trey Burke","Timberwolves"],[2002,27,"Chris Jefferies","Lakers"],[2003,1,"LeBron James","Cavaliers"],[2011,5,"Jonas Valanciunas","Raptors"],[2010,4,"Wesley Johnson","Timberwolves"],[2016,29,"Dejounte Murray","Spurs"],[2013,45,"Marko Todorovic","Trail Blazers"],[2007,41,"Chris Richard","Timberwolves"],[2016,13,"Georgios Papagiannis","Kings"],[2002,43,"Lonny Baxter","Bulls"],[2011,10,"Jimmer Fredette","Bucks"],[2009,20,"Eric Maynor","Jazz"],[2013,22,"Mason Plumlee","Nets"],[2003,43,"Keith Bogans","Bucks"],[2006,36,"Craig Smith","Timberwolves"],[2015,21,"Justin Anderson","Mavericks"],[2014,37,"DeAndre Daniels","Raptors"],[2015,27,"Larry Nance Jr.","Lakers"],[2003,41,"Willie Green","SuperSonics"],[2003,11,"Mickael Pietrus","Warriors"],[2007,3,"Al Horford","Hawks"],[2012,11,"Meyers Leonard","Trail Blazers"],[2004,44,"Tim Pickett","Hornets"],[2014,27,"Bogdan Bogdanovic","Suns"],[2015,6,"Willie Cauley-Stein","Kings"],[2014,43,"Edy Tavares","Hawks"],[2007,22,"Jared Dudley","Bobcats"],[2003,29,"Josh Howard","Mavericks"],[2008,44,"Ante Tomic","Jazz"],[2013,34,"Isaiah Canaan","Rockets"],[2002,32,"Vincent Yarbrough","Nuggets"],[2013,17,"Dennis Schroder","Hawks"],[2008,41,"Nathan Jawai","Pacers"],[2010,23,"Trevor Booker","Timberwolves"],[2002,2,"Jay Williams","Bulls"],[2009,10,"Brandon Jennings","Bucks"],[2008,4,"Russell Westbrook","Thunder"],[2008,19,"JJ Hickson","Cavaliers"],[2007,14,"Al Thornton","Clippers"],[2001,38,"Michael Wright","Knicks"],[2015,26,"Nikola Milutinov","Spurs"],[2009,9,"DeMar DeRozan","Raptors"],[2001,17,"Michael Bradley","Raptors"],[2009,14,"Earl Clark","Suns"],[2005,35,"Ricky Sanchez","Trail Blazers"],[2012,42,"Doron Lamb","Bucks"],[2007,21,"Daequan Cook","76ers"],[2015,38,"Darrun Hilliard","Pistons"],[2001,7,"Eddie Griffin","Nets"],[2012,5,"Thomas Robinson","Kings"],[2005,41,"Roko Ukic","Raptors"],[2013,16,"Lucas Nogueira","Celtics"],[2011,45,"Josh Harrellson","Hornets"],[2009,22,"Victor Claver","Trail Blazers"],[2008,43,"Patrick Ewing","Kings"],[2001,8,"DeSagana Diop","Cavaliers"],[2016,35,"Rade Zagorac","Celtics"],[2016,16,"Guerschon Yabusele","Celtics"],[2011,6,"Jan Vesely","Wizards"],[2005,12,"Yaroslav Korolev","Clippers"],[2006,13,"Thabo Sefolosha","76ers"],[2002,11,"Jared Jeffries","Wizards"],[2005,27,"Linas Kleiza","Trail Blazers"],[2004,24,"Delonte West","Celtics"],[2014,40,"Glenn Robinson III","Timberwolves"],[2007,12,"Thaddeus Young","76ers"],[2016,9,"Jakob Poeltl","Raptors"],[2016,37,"Chinanu Onuaku","Rockets"],[2001,29,"Trenton Hassell","Bulls"],[2006,10,"Mouhamed Sene","SuperSonics"],[2009,40,"Derrick Brown","Bobcats"],[2015,15,"Kelly Oubre Jr.","Hawks"],[2009,33,"Dante Cunningham","Trail Blazers"],[2012,41,"Tyshawn Taylor","Trail Blazers"],[2011,3,"Enes Kanter","Jazz"],[2007,19,"Javaris Crittenton","Lakers"],[2014,28,"C.J. Wilcox","Clippers"],[2013,10,"CJ McCollum","Trail Blazers"],[2008,6,"Danilo Gallinari","Knicks"],[2009,43,"Marcus Thornton","Heat"],[2011,43,"Malcolm Lee","Bulls"],[2016,2,"Brandon Ingram","Lakers"],[2013,18,"Shane Larkin","Hawks"],[2013,30,"Nemanja Nedovic","Suns"],[2014,34,"Cleanthony Early","Knicks"],[2009,30,"Christian Eyenga","Cavaliers"],[2001,25,"Gerald Wallace","Kings"],[2003,35,"Szymon Szewczyk","Bucks"],[2014,33,"Joe Harris","Cavaliers"],[2014,15,"Adreian Payne","Hawks"],[2012,18,"Terrence Jones","Rockets"],[2015,1,"Karl-Anthony Towns","Timberwolves"],[2016,45,"Demetrius Jackson","Celtics"],[2011,14,"Marcus Morris Sr.","Rockets"],[2001,24,"Raul Lopez","Jazz"],[2011,9,"Kemba Walker","Bobcats"],[2015,41,"Pat Connaughton","Nets"],[2016,33,"Cheick Diallo","Clippers"],[2006,5,"Shelden Williams","Hawks"],[2005,25,"Johan Petro","SuperSonics"],[2004,13,"Sebastian Telfair","Trail Blazers"],[2004,36,"Antonio Burks","Magic"],[2004,11,"Andris Biedrins","Warriors"],[2008,16,"Marreese Speights","76ers"],[2014,25,"Clint Capela","Rockets"],[2010,32,"Dexter Pittman","Heat"],[2010,21,"Craig Brackins","Thunder"],[2009,17,"Jrue Holiday","76ers"],[2013,6,"Nerlens Noel","Pelicans"],[2015,11,"Myles Turner","Pacers"],[2011,17,"Iman Shumpert","Knicks"],[2009,16,"James Johnson","Bulls"],[2012,30,"Festus Ezeli","Warriors"],[2008,11,"Jerryd Bayless","Pacers"],[2005,38,"Travis Diener","Magic"],[2011,24,"Reggie Jackson","Thunder"],[2004,18,"JR Smith","Hornets"],[2010,14,"Patrick Patterson","Rockets"],[2006,31,"James White","Trail Blazers"],[2010,10,"Paul George","Pacers"],[2010,22,"Elliot Williams","Trail Blazers"],[2010,44,"Jerome Jordan","Bucks"],[2006,25,"Shannon Brown","Cavaliers"],[2001,9,"Rodney White","Pistons"],[2011,35,"Tyler Honeycutt","Kings"],[2010,38,"Andy Rautins","Knicks"],[2011,13,"Markieff Morris","Suns"],[2004,10,"Luke Jackson","Cavaliers"],[2003,17,"Zarko Cabarkapa","Suns"],[2014,22,"Jordan Adams","Grizzlies"],[2001,4,"Eddy Curry","Bulls"],[2011,29,"Cory Joseph","Spurs"],[2006,8,"Rudy Gay","Rockets"],[2011,15,"Kawhi Leonard","Pacers"],[2003,21,"Boris Diaw","Hawks"],[2013,20,"Tony Snell","Bulls"],[2006,38,"Kosta Perovic","Warriors"],[2016,21,"DeAndre Bembry","Hawks"],[2002,20,"Kareem Rush","Raptors"],[2003,38,"Steve Blake","Wizards"],[2009,32,"Jermaine Taylor","Wizards"],[2001,16,"Kirk Haston","Hornets"],[2007,32,"Gabe Pruitt","Celtics"],[2002,9,"Amare Stoudemire","Suns"],[2008,24,"Serge Ibaka","Thunder"],[2016,36,"Malcolm Brogdon","Bucks"],[2015,20,"Delon Wright","Raptors"],[2015,32,"Montrezl Harrell","Rockets"],[2003,2,"Darko Milicic","Pistons"],[2015,33,"Jordan Mickey","Celtics"],[2001,44,"Sean Lampley","Bulls"],[2015,36,"Rakeem Christmas","Timberwolves"],[2001,36,"Damone Brown","76ers"],[2004,37,"Royal Ivey","Hawks"],[2005,18,"Gerald Green","Celtics"],[2009,25,"Rodrigue Beaubois","Thunder"],[2013,26,"Andre Roberson","Timberwolves"],[2014,32,"KJ McDaniels","76ers"],[2016,39,"David Michineau","Pelicans"],[2005,44,"Martynas Andriuskevicius","Magic"],[2003,13,"Marcus Banks","Grizzlies"],[2015,43,"Joe Young","Pacers"],[2013,29,"Archie Goodwin","Thunder"],[2007,4,"Mike Conley","Grizzlies"],[2014,10,"Elfrid Payton","76ers"],[2005,1,"Andrew Bogut","Bucks"],[2007,20,"Jason Smith","Heat"],[2016,38,"Patrick McCaw","Warriors"],[2006,33,"Solomon Jones","Hawks"],[2009,7,"Stephen Curry","Warriors"],[2008,28,"Donte Greene","Grizzlies"],[2005,13,"Sean May","Bobcats"],[2014,6,"Marcus Smart","Celtics"],[2002,23,"Tayshaun Prince","Pistons"],[2004,38,"Chris Duhon","Bulls"],[2006,29,"Mardy Collins","Knicks"],[2011,4,"Tristan Thompson","Cavaliers"],[2007,37,"Josh McRoberts","Trail Blazers"],[2006,11,"JJ Redick","Magic"],[2002,41,"Flip Murray","Bucks"],[2008,29,"DJ White","Pistons"],[2002,29,"Steve Logan","Warriors"],[2009,2,"Hasheem Thabeet","Grizzlies"],[2012,1,"Anthony Davis","Hornets"],[2006,18,"Oleksiy Pecherov","Wizards"],[2016,7,"Jamal Murray","Nuggets"],[2001,5,"Jason Richardson","Warriors"],[2011,21,"Nolan Smith","Trail Blazers"],[2004,35,"Andre Emmett","SuperSonics"],[2001,27,"Jamaal Tinsley","Grizzlies"],[2004,1,"Dwight Howard","Magic"],[2005,32,"Daniel Ewing","Clippers"],[2003,45,"Matt Bonner","Bulls"],[2009,26,"Taj Gibson","Bulls"],[2010,30,"Lazar Hayward","Wizards"],[2006,22,"Marcus Williams","Nets"],[2003,22,"Zoran Planinic","Nets"],[2001,33,"Terence Morris","Hawks"],[2012,28,"Perry Jones III","Thunder"],[2001,15,"Steven Hunter","Magic"],[2001,23,"Brandon Armstrong","Rockets"],[2006,14,"Ronnie Brewer","Jazz"],[2011,39,"Jeremy Tyler","Bobcats"],[2008,13,"Brandon Rush","Trail Blazers"],[2016,34,"Tyler Ulis","Suns"],[2014,1,"Andrew Wiggins","Cavaliers"],[2010,7,"Greg Monroe","Pistons"],[2011,33,"Kyle Singler","Pistons"],[2003,19,"Sasha Pavlovic","Jazz"],[2011,18,"Chris Singleton","Wizards"],[2014,23,"Rodney Hood","Jazz"],[2005,40,"Monta Ellis","Warriors"],[2009,39,"Jonas Jerebko","Pistons"],[2009,31,"Jeff Ayres","Kings"],[2011,22,"Kenneth Faried","Nuggets"],[2015,28,"RJ Hunter","Celtics"],[2013,35,"Glen Rice","76ers"],[2003,9,"Michael Sweetney","Knicks"],[2006,9,"Patrick OBryant","Warriors"],[2003,40,"Derrick Zimmerman","Warriors"],[2012,24,"Jared Cunningham","Cavaliers"],[2005,21,"Nate Robinson","Suns"],[2012,21,"Jared Sullinger","Celtics"],[2006,28,"Maurice Ager","Mavericks"],[2005,22,"Jarrett Jack","Nuggets"],[2008,34,"Mario Chalmers","Timberwolves"],[2003,6,"Chris Kaman","Clippers"],[2012,3,"Bradley Beal","Wizards"],[2016,41,"Stephen Zimmerman","Magic"],[2012,4,"Dion Waiters","Cavaliers"],[2010,20,"James Anderson","Spurs"],[2013,14,"Shabazz Muhammad","Jazz"],[2001,19,"Zach Randolph","Trail Blazers"],[2016,23,"Ante Zizic","Celtics"],[2013,12,"Steven Adams","Thunder"],[2016,17,"Wade Baldwin IV","Grizzlies"],[2005,10,"Andrew Bynum","Lakers"],[2007,16,"Nick Young","Wizards"],[2011,38,"Chandler Parsons","Rockets"],[2009,5,"Ricky Rubio","Timberwolves"],[2015,18,"Sam Dekker","Rockets"],[2003,37,"Travis Hansen","Hawks"],[2007,33,"Marcus Williams","Spurs"],[2005,17,"Danny Granger","Pacers"],[2008,9,"D.J. Augustin","Bobcats"],[2006,17,"Shawne Williams","Pacers"],[2007,17,"Sean Williams","Nets"],[2011,1,"Kyrie Irving","Cavaliers"],[2016,26,"Furkan Korkmaz","76ers"],[2004,14,"Kris Humphries","Jazz"],[2011,31,"Bojan Bogdanovic","Heat"],[2001,6,"Shane Battier","Grizzlies"],[2013,8,"Kentavious Caldwell-Pope","Pistons"],[2010,40,"Lance Stephenson","Pacers"],[2013,39,"Jeff Withey","Trail Blazers"],[2015,39,"Juan Pablo Vaulet","Hornets"],[2008,10,"Brook Lopez","Nets"],[2013,37,"Tony Mitchell","Pistons"],[2006,7,"Randy Foye","Celtics"],[2016,31,"Deyonta Davis","Celtics"],[2016,28,"Skal Labissiere","Kings"],[2004,9,"Andre Iguodala","76ers"],[2002,28,"Dan Dickau","Kings"],[2008,35,"DeAndre Jordan","Clippers"],[2008,21,"Ryan Anderson","Nets"],[2006,42,"Daniel Gibson","Cavaliers"],[2011,34,"Shelvin Mack","Wizards"],[2003,10,"Jarvis Hayes","Wizards"],[2007,39,"Stanko Barac","Heat"],[2009,21,"Darren Collison","Hornets"],[2006,35,"P.J. Tucker","Raptors"],[2007,24,"Rudy Fernandez","Suns"],[2002,34,"Carlos Boozer","Cavaliers"],[2013,2,"Victor Oladipo","Magic"],[2002,39,"Juan Carlos Navarro","Wizards"],[2015,10,"Justise Winslow","Heat"],[2006,41,"James Augustine","Magic"],[2010,13,"Ed Davis","Raptors"],[2001,28,"Tony Parker","Spurs"],[2008,31,"Nikola Pekovic","Timberwolves"],[2010,8,"Al-Farouq Aminu","Clippers"],[2002,5,"Nikoloz Tskitishvili","Nuggets"],[2002,26,"John Salmons","Spurs"],[2005,2,"Marvin Williams","Hawks"],[2006,3,"Adam Morrison","Bobcats"],[2003,39,"Slavko Vranes","Knicks"],[2016,25,"Brice Johnson","Clippers"],[2001,34,"Brian Scalabrine","Nets"],[2010,26,"Quincy Pondexter","Thunder"],[2010,9,"Gordon Hayward","Jazz"],[2010,28,"Greivis Vasquez","Grizzlies"],[2002,36,"David Andersen","Hawks"],[2002,33,"Dan Gadzuric","Bucks"],[2008,25,"Nicolas Batum","Rockets"],[2012,37,"Quincy Acy","Raptors"],[2008,5,"Kevin Love","Grizzlies"],[2016,8,"Marquese Chriss","Suns"],[2001,39,"Earl Watson","SuperSonics"],[2011,19,"Tobias Harris","Bobcats"],[2003,7,"Kirk Hinrich","Bulls"],[2009,36,"Sam Young","Grizzlies"],[2014,39,"Jerami Grant","76ers"],[2006,4,"Tyrus Thomas","Trail Blazers"],[2016,20,"Caris LeVert","Pacers"],[2007,25,"Morris Almond","Jazz"],[2016,24,"Timothe Luwawu-Cabarrot","76ers"],[2006,6,"Brandon Roy","Timberwolves"],[2013,4,"Cody Zeller","Bobcats"],[2015,34,"Anthony Brown","Lakers"],[2015,30,"Kevon Looney","Warriors"],[2005,36,"Ersan Ilyasova","Bucks"],[2002,19,"Ryan Humphrey","Jazz"],[2003,4,"Chris Bosh","Raptors"],[2005,43,"Mile Ilic","Nets"],[2013,21,"Gorgui Dieng","Jazz"],[2006,32,"Steve Novak","Rockets"],[2011,25,"MarShon Brooks","Celtics"],[2007,2,"Kevin Durant","SuperSonics"],[2014,45,"Dwight Powell","Hornets"],[2010,34,"Armon Johnson","Trail Blazers"],[2002,12,"Melvin Ely","Clippers"],[2002,3,"Mike Dunleavy","Warriors"],[2013,13,"Kelly Olynyk","Mavericks"],[2004,41,"David Young","SuperSonics"],[2014,13,"Zach LaVine","Timberwolves"],[2014,31,"Damien Inglis","Bucks"],[2006,20,"Renaldo Balkman","Knicks"],[2005,4,"Chris Paul","Hornets"],[2011,37,"Trey Thompkins","Clippers"],[2015,8,"Stanley Johnson","Pistons"],[2015,7,"Emmanuel Mudiay","Nuggets"],[2009,35,"DaJuan Summers","Pistons"],[2012,26,"Miles Plumlee","Pacers"],[2011,23,"Nikola Mirotic","Rockets"],[2014,16,"Jusuf Nurkic","Bulls"],[2002,16,"Jiri Welsch","76ers"],[2003,31,"Jason Kapono","Cavaliers"],[2001,41,"Bobby Simmons","SuperSonics"],[2006,45,"Alexander Johnson","Pacers"],[2016,12,"Taurean Prince","Jazz"],[2005,33,"Brandon Bass","Hornets"],[2004,29,"David Harrison","Pacers"],[2015,16,"Terry Rozier","Celtics"],[2012,39,"Khris Middleton","Pistons"],[2009,1,"Blake Griffin","Clippers"],[2004,2,"Emeka Okafor","Bobcats"],[2014,7,"Julius Randle","Lakers"],[2012,7,"Harrison Barnes","Warriors"],[2012,13,"Kendall Marshall","Suns"],[2012,8,"Terrence Ross","Raptors"],[2014,36,"Johnny OBryant III","Bucks"],[2004,3,"Ben Gordon","Bulls"],[2012,31,"Jeffery Taylor","Bobcats"],[2012,43,"Mike Scott","Hawks"],[2002,4,"Drew Gooden","Grizzlies"],[2016,22,"Malachi Richardson","Hornets"],[2007,9,"Joakim Noah","Bulls"],[2012,12,"Jeremy Lamb","Rockets"],[2009,41,"Jodie Meeks","Bucks"],[2016,18,"Henry Ellenson","Pistons"],[2012,2,"Michael Kidd-Gilchrist","Bobcats"],[2015,19,"Jerian Grant","Wizards"],[2013,28,"Livio Jean-Charles","Spurs"],[2012,6,"Damian Lillard","Trail Blazers"],[2003,24,"Brian Cook","Lakers"],[2001,13,"Richard Jefferson","Rockets"],[2003,12,"Nick Collison","SuperSonics"],[2003,15,"Reece Gaines","Magic"],[2012,19,"Andrew Nicholson","Magic"],[2003,25,"Carlos Delfino","Pistons"],[2014,20,"Bruno Caboclo","Raptors"],[2002,21,"Qyntel Woods","Trail Blazers"],[2005,20,"Julius Hodge","Nuggets"],[2002,6,"Dajuan Wagner","Cavaliers"],[2006,19,"Quincy Douby","Kings"],[2010,24,"Damion James","Hawks"],[2011,32,"Justin Harper","Cavaliers"],[2013,19,"Sergey Karasev","Cavaliers"],[2010,43,"Devin Ebanks","Lakers"],[2002,14,"Fred Jones","Pacers"],[2004,7,"Luol Deng","Suns"],[2015,45,"Marcus Thornton","Celtics"],[2014,17,"James Young","Celtics"],[2007,18,"Marco Belinelli","Warriors"],[2005,16,"Joey Graham","Raptors"],[2009,45,"Nick Calathes","Timberwolves"],[2014,11,"Doug McDermott","Nuggets"],[2001,22,"Jeryl Sasser","Magic"],[2008,20,"Alexis Ajinca","Bobcats"],[2010,31,"Tibor Pleiss","Nets"],[2014,18,"Tyler Ennis","Suns"],[2003,14,"Luke Ridnour","SuperSonics"],[2014,3,"Joel Embiid","76ers"],[2007,13,"Julian Wright","Hornets"],[2011,36,"Jordan Williams","Nets"],[2007,40,"Sun Sun","Lakers"],[2015,22,"Bobby Portis","Bulls"],[2016,42,"Isaiah Whitehead","Nets"],[2014,12,"Dario Saric","Magic"],[2011,28,"Norris Cole","Bulls"],[2008,39,"Sonny Weems","Bulls"],[2005,29,"Wayne Simien","Heat"],[2008,36,"Omer Asik","Trail Blazers"],[2015,35,"Willy Hernangomez","76ers"],[2002,10,"Caron Butler","Heat"],[2012,17,"Tyler Zeller","Mavericks"],[2007,11,"Acie Law","Hawks"],[2005,26,"Jason Maxiell","Pistons"],[2001,45,"Loren Woods","Timberwolves"],[2010,12,"Xavier Henry","Grizzlies"],[2012,20,"Evan Fournier","Nuggets"],[2004,6,"Josh Childress","Hawks"],[2016,27,"Pascal Siakam","Raptors"],[2014,26,"PJ Hairston","Heat"],[2015,17,"Rashad Vaughn","Bucks"],[2002,42,"Jason Jennings","Trail Blazers"],[2004,8,"Rafael Araujo","Raptors"],[2016,4,"Dragan Bender","Suns"],[2002,30,"Roger Mason Jr.","Bulls"],[2011,12,"Alec Burks","Jazz"],[2011,7,"Bismack Biyombo","Kings"],[2003,33,"Jerome Beasley","Heat"],[2008,7,"Eric Gordon","Clippers"],[2009,38,"Jon Brockman","Trail Blazers"],[2006,26,"Jordan Farmar","Lakers"],[2007,35,"Glen Davis","SuperSonics"],[2012,27,"Arnett Moultrie","Heat"],[2006,43,"Marcus Vinicius","Hornets"],[2013,25,"Reggie Bullock","Clippers"],[2008,23,"Kosta Koufos","Jazz"],[2006,12,"Hilton Armstrong","Hornets"],[2012,35,"Draymond Green","Warriors"],[2015,40,"Josh Richardson","Heat"],[2014,4,"Aaron Gordon","Magic"],[2005,9,"Ike Diogu","Warriors"],[2013,40,"Grant Jerrett","Trail Blazers"],[2011,40,"Jon Leuer","Bucks"],[2007,10,"Spencer Hawes","Kings"],[2002,25,"Frank Williams","Nuggets"],[2005,3,"Deron Williams","Jazz"],[2012,22,"Fab Melo","Celtics"],[2014,5,"Dante Exum","Jazz"],[2001,12,"Vladimir Radmanovic","SuperSonics"],[2001,26,"Samuel Dalembert","76ers"],[2013,3,"Otto Porter Jr.","Wizards"],[2004,28,"Beno Udrih","Spurs"],[2006,30,"Joel Freeland","Trail Blazers"],[2009,8,"Jordan Hill","Knicks"],[2001,21,"Joseph Forte","Celtics"],[2014,42,"Nick Johnson","Rockets"],[2005,8,"Channing Frye","Knicks"],[2002,37,"Tito Maddox","Rockets"],[2004,32,"Peter John Ramos","Wizards"],[2007,38,"Kyrylo Fesenko","76ers"],[2001,31,"Omar Cook","Magic"],[2005,28,"Ian Mahinmi","Spurs"],[2007,34,"Nick Fazekas","Mavericks"],[2013,42,"Pierre Jackson","76ers"],[2004,21,"Pavel Podkolzin","Jazz"],[2012,32,"Tomas Satoransky","Wizards"],[2016,10,"Thon Maker","Bucks"],[2014,19,"Gary Harris","Bulls"],[2013,1,"Anthony Bennett","Cavaliers"],[2004,19,"Dorell Wright","Heat"],[2012,25,"Tony Wroten","Grizzlies"],[2001,35,"Jeff Trepagnier","Cavaliers"],[2010,29,"Daniel Orton","Magic"],[2001,1,"Kwame Brown","Wizards"],[2015,31,"Cedi Osman","Timberwolves"],[2007,5,"Jeff Green","Celtics"],[2007,29,"Alando Tucker","Suns"],[2001,43,"Kyle Hill","Mavericks"],[2011,2,"Derrick Williams","Timberwolves"],[2008,15,"Robin Lopez","Suns"],[2001,32,"Will Solomon","Grizzlies"],[2004,20,"Jameer Nelson","Nuggets"],[2007,8,"Brandan Wright","Bobcats"],[2002,31,"Robert Archibald","Grizzlies"],[2013,31,"Allen Crabbe","Cavaliers"],[2003,30,"Maciej Lampe","Knicks"],[2002,44,"Sam Clancy","76ers"],[2005,15,"Antoine Wright","Nets"],[2005,19,"Hakim Warrick","Grizzlies"],[2016,3,"Jaylen Brown","Celtics"],[2010,37,"Darington Hobson","Bucks"],[2016,32,"Ivica Zubac","Lakers"],[2010,35,"Nemanja Bjelica","Wizards"],[2009,13,"Tyler Hansbrough","Pacers"],[2001,11,"Kedrick Brown","Celtics"],[2010,45,"Paulao Prestes","Timberwolves"],[2011,30,"Jimmy Butler","Bulls"],[2016,15,"Juancho Hernangomez","Nuggets"],[2006,16,"Rodney Carney","Bulls"],[2014,24,"Shabazz Napier","Hornets"],[2008,2,"Michael Beasley","Heat"],[2002,8,"Chris Wilcox","Clippers"],[2014,9,"Noah Vonleh","Hornets"],[2009,4,"Tyreke Evans","Kings"],[2014,21,"Mitch McGary","Thunder"],[2015,4,"Kristaps Porzingis","Knicks"],[2003,3,"Carmelo Anthony","Nuggets"],[2015,5,"Mario Hezonja","Magic"],[2010,16,"Luke Babbitt","Timberwolves"],[2004,40,"Justin Reed","Celtics"],[2004,16,"Kirk Snyder","Jazz"],[2001,2,"Tyson Chandler","Clippers"]],[["2003-06-15","Spurs","Nets",88,77],["2005-06-21","Pistons","Spurs",95,86],["2006-05-28","Mavericks","Suns",95,88],["2006-05-26","Mavericks","Suns",105,98],["2013-06-13","Heat","Spurs",109,93],["2008-06-08","Celtics","Lakers",108,102],["2006-05-30","Suns","Mavericks",106,86],["2007-06-07","Spurs","Cavaliers",85,76],["2008-05-27","Lakers","Spurs",93,91],["2002-05-05","Pistons","Celtics",96,84],["2011-05-24","Heat","Bulls",101,93],["2001-06-08","Lakers","76ers",98,89],["1998-05-08","Lakers","SuperSonics",119,103],["2005-06-04","Pistons","Heat",91,66],["2014-05-30","Heat","Pacers",117,92],["2008-05-26","Pistons","Celtics",94,75],["2005-05-02","Wizards","Bulls",106,99],["2003-04-24","Timberwolves","Lakers",114,110],["2003-05-20","Nets","Pistons",88,86],["2004-05-25","Lakers","Timberwolves",100,89],["2010-05-17","Lakers","Suns",128,107],["2005-06-01","Spurs","Suns",101,95],["2009-06-09","Magic","Lakers",108,104],["1999-05-09","Pacers","Bucks",110,88],["2006-05-03","Cavaliers","Wizards",121,120],["2007-05-13","Bulls","Pistons",102,87],["1998-05-27","Bulls","Pacers",106,87],["2011-06-09","Mavericks","Heat",112,103],["2010-05-28","Celtics","Magic",96,84],["2004-05-29","Timberwolves","Lakers",98,96],["2006-05-16","Heat","Nets",106,105],["2011-05-25","Mavericks","Thunder",100,96],["2014-05-15","Thunder","Clippers",104,98],["2004-05-23","Timberwolves","Lakers",89,71],["2010-06-08","Lakers","Celtics",91,84],["2015-06-14","Warriors","Cavaliers",104,91],["2009-05-28","Cavaliers","Magic",112,102],["2005-05-17","Spurs","SuperSonics",103,90],["2014-05-29","Spurs","Thunder",117,89],["2005-05-31","Pistons","Heat",106,96],["2007-06-02","Cavaliers","Pistons",98,82],["2011-05-26","Heat","Bulls",83,80],["2004-06-06","Pistons","Lakers",87,75],["2010-06-17","Lakers","Celtics",83,79],["2001-04-24","Jazz","Mavericks",109,98],["2010-06-03","Lakers","Celtics",102,89],["1999-06-21","Knicks","Spurs",89,81],["2001-05-24","Bucks","76ers",92,78],["2009-05-09","Cavaliers","Hawks",97,82],["2007-05-27","Cavaliers","Pistons",88,82],["2009-05-24","Magic","Cavaliers",99,89],["2003-05-25","Spurs","Mavericks",102,95],["2006-05-27","Heat","Pistons",98,83],["2007-04-29","Nets","Raptors",102,81],["2005-06-06","Pistons","Heat",88,82],["2006-05-25","Pistons","Heat",92,88],["2003-04-20","Lakers","Timberwolves",117,98],["2013-05-28","Pacers","Heat",99,92],["2010-06-06","Celtics","Lakers",103,94],["2007-05-05","Jazz","Rockets",103,99],["2010-05-24","Magic","Celtics",96,92],["2005-05-19","Pistons","Pacers",88,79],["2014-05-26","Heat","Pacers",102,90],["2011-06-12","Mavericks","Heat",105,95],["2015-05-24","Cavaliers","Hawks",114,111],["2011-04-20","Spurs","Grizzlies",93,87],["2000-05-14","Suns","Lakers",117,98],["2005-06-23","Spurs","Pistons",81,74],["2006-06-01","Mavericks","Suns",117,101],["2014-05-19","Spurs","Thunder",122,105],["2002-05-25","Celtics","Nets",94,90],["2006-06-03","Mavericks","Suns",102,93],["2013-06-01","Pacers","Heat",91,77],["2001-05-30","76ers","Bucks",89,88],["2015-05-27","Warriors","Rockets",104,90],["1998-05-10","Jazz","Spurs",82,73],["2007-05-30","Spurs","Jazz",109,84],["2007-05-26","Jazz","Spurs",109,83],["2006-06-15","Heat","Mavericks",98,74],["2006-05-23","Heat","Pistons",91,86],["2009-05-17","Magic","Celtics",101,82],["2010-05-23","Suns","Lakers",118,109],["2011-05-31","Heat","Mavericks",92,84],["2008-06-05","Celtics","Lakers",98,88],["2007-06-12","Spurs","Cavaliers",75,72],["2010-04-29","Spurs","Mavericks",97,87],["2009-05-23","Lakers","Nuggets",103,97],["2003-06-04","Spurs","Nets",101,89],["2013-05-25","Spurs","Grizzlies",104,93],["2011-04-28","Hawks","Magic",84,81],["2003-05-21","Spurs","Mavericks",119,106],["1998-05-24","Jazz","Lakers",96,92],["2010-05-27","Lakers","Suns",103,101],["2004-06-01","Pistons","Pacers",69,65],["2004-04-17","Spurs","Grizzlies",98,74],["2011-04-23","Thunder","Nuggets",97,94],["2010-06-10","Celtics","Lakers",96,89],["2009-06-04","Lakers","Magic",100,75],["1998-06-03","Jazz","Bulls",88,85],["2009-04-26","Rockets","Trail Blazers",89,88],["2003-05-22","Nets","Pistons",97,85],["2000-05-02","Suns","Spurs",89,78],["2000-05-25","Pacers","Knicks",88,84],["2013-05-08","Warriors","Spurs",100,91],["2014-05-21","Spurs","Thunder",112,77],["2009-05-21","Nuggets","Lakers",106,103],["2001-06-03","76ers","Bucks",108,91],["2014-05-27","Thunder","Spurs",105,92],["2015-05-12","Rockets","Clippers",124,103],["2015-06-04","Warriors","Cavaliers",108,100],["2008-06-15","Lakers","Celtics",103,98],["2011-06-07","Mavericks","Heat",86,83],["2004-05-21","Lakers","Timberwolves",97,88],["2010-05-26","Magic","Celtics",113,92],["2009-06-07","Lakers","Magic",101,96],["2007-06-10","Spurs","Cavaliers",103,92],["2005-05-07","Pacers","Celtics",97,70],["2002-05-28","Kings","Lakers",92,91],["2015-04-27","Nets","Hawks",120,115],["2009-05-19","Lakers","Nuggets",105,103],["2011-05-21","Mavericks","Thunder",93,87],["2006-06-02","Heat","Pistons",95,78],["2014-05-20","Heat","Pacers",87,83],["2015-04-26","Wizards","Raptors",125,94],["1998-05-25","Pacers","Bulls",96,94],["2001-05-28","76ers","Bucks",89,83],["2010-05-22","Celtics","Magic",94,71],["1998-04-27","Spurs","Suns",100,88],["2014-04-26","Pacers","Hawks",91,88],["2013-05-30","Heat","Pacers",90,79],["2002-05-27","Nets","Celtics",94,92],["2010-04-21","Magic","Bobcats",92,77],["2011-05-23","Mavericks","Thunder",112,105],["2008-06-12","Celtics","Lakers",97,91],["2004-04-27","Hornets","Heat",96,85],["2009-06-11","Lakers","Magic",99,91],["2001-06-01","Bucks","76ers",110,100],["2002-06-12","Lakers","Nets",113,107],["2004-06-15","Pistons","Lakers",100,87],["2013-05-03","Thunder","Rockets",103,94],["2007-05-28","Spurs","Jazz",91,79],["2015-05-20","Cavaliers","Hawks",97,89],["2015-06-07","Cavaliers","Warriors",95,93],["2012-05-10","Nuggets","Lakers",113,96],["1998-05-31","Bulls","Pacers",88,83],["2006-05-31","Pistons","Heat",91,78],["2015-05-26","Cavaliers","Hawks",118,88],["2005-06-12","Spurs","Pistons",97,76],["2008-05-30","Celtics","Pistons",89,81],["2009-05-25","Nuggets","Lakers",120,101],["1999-05-23","Pacers","76ers",89,86],["2013-04-23","Heat","Bucks",98,86],["2003-05-29","Spurs","Mavericks",90,78],["2005-05-29","Heat","Pistons",113,104],["2001-05-08","Bucks","Hornets",91,90],["2012-04-29","Spurs","Jazz",106,91],["2006-05-22","Mavericks","Spurs",119,111],["1998-06-07","Bulls","Jazz",96,54],["2013-06-18","Heat","Spurs",103,100],["2000-06-16","Pacers","Lakers",120,87],["2013-06-09","Heat","Spurs",103,84],["2004-05-30","Pistons","Pacers",83,65],["2005-06-14","Pistons","Spurs",96,79],["2001-05-26","Bucks","76ers",80,74],["2005-05-28","Spurs","Suns",102,92],["2014-06-15","Spurs","Heat",104,87],["2006-06-20","Heat","Mavericks",95,92],["2006-06-11","Mavericks","Heat",99,85],["2008-06-10","Lakers","Celtics",87,81],["2000-06-09","Lakers","Pacers",111,104],["2008-04-28","Hawks","Celtics",97,92],["2010-05-25","Suns","Lakers",115,106],["2013-05-05","Thunder","Grizzlies",93,91],["2013-06-03","Heat","Pacers",99,76],["2011-06-02","Mavericks","Heat",95,93],["2003-06-11","Nets","Spurs",77,76],["2014-04-22","Raptors","Nets",100,95],["2002-05-31","Nets","Celtics",96,88],["2015-05-25","Rockets","Warriors",128,115],["2007-05-15","Jazz","Warriors",100,87],["2004-05-31","Lakers","Timberwolves",96,90],["2002-05-31","Lakers","Kings",106,102],["2014-04-29","Wizards","Bulls",75,69],["2007-05-22","Spurs","Jazz",105,96],["2014-05-25","Thunder","Spurs",106,97],["2008-05-29","Lakers","Spurs",100,92],["2014-06-08","Heat","Spurs",98,96],["2015-05-14","Rockets","Clippers",119,107],["2006-06-18","Heat","Mavericks",101,100],["2004-04-29","Kings","Mavericks",119,118],["2011-06-05","Heat","Mavericks",88,86],["2013-06-11","Spurs","Heat",113,77],["2002-06-05","Lakers","Nets",99,94],["2007-05-11","Warriors","Jazz",125,105],["2010-05-29","Lakers","Suns",111,103],["2000-06-11","Pacers","Lakers",100,91],["2013-06-06","Spurs","Heat",92,88],["2011-05-08","Hawks","Bulls",100,88],["2008-05-22","Pistons","Celtics",103,97],["2005-04-30","Celtics","Pacers",110,79],["2014-05-28","Pacers","Heat",93,90],["2015-05-23","Warriors","Rockets",115,80],["2005-05-20","Suns","Mavericks",130,126],["2014-05-31","Spurs","Thunder",112,107],["2002-06-09","Lakers","Nets",106,103],["1998-04-29","Spurs","Suns",99,80],["2000-06-02","Trail Blazers","Lakers",103,93],["2009-05-27","Lakers","Nuggets",103,94],["2015-05-22","Cavaliers","Hawks",94,82],["2000-05-29","Knicks","Pacers",91,89],["2003-06-08","Spurs","Nets",84,79],["2006-06-13","Heat","Mavericks",98,96],["2005-06-09","Spurs","Pistons",84,69],["2007-06-14","Spurs","Cavaliers",83,82],["2000-05-28","Lakers","Trail Blazers",103,91],["2008-05-28","Celtics","Pistons",106,102],["2003-06-06","Nets","Spurs",87,85],["1998-04-23","Spurs","Suns",102,96],["2000-06-02","Pacers","Knicks",93,80],["2001-06-10","Lakers","76ers",96,91],["2010-06-15","Lakers","Celtics",89,67],["1998-06-12","Jazz","Bulls",83,81],["2009-05-26","Magic","Cavaliers",116,114],["2002-06-07","Lakers","Nets",106,83],["2004-06-10","Pistons","Lakers",88,68],["2001-06-13","Lakers","76ers",100,86],["2000-05-31","Pacers","Knicks",88,79],["2014-05-08","Spurs","Trail Blazers",114,97],["2004-05-18","Pacers","Heat",73,70],["2000-06-19","Lakers","Pacers",116,111],["2009-06-14","Lakers","Magic",99,86],["2003-05-24","Nets","Pistons",102,82],["2013-04-20","Nets","Bulls",106,89],["2014-06-05","Spurs","Heat",110,95],["2014-05-18","Pacers","Heat",107,96],["2005-06-16","Pistons","Spurs",102,71],["2006-06-08","Mavericks","Heat",90,80],["2000-05-30","Trail Blazers","Lakers",96,88],["2006-05-02","Suns","Lakers",114,97],["2004-06-08","Lakers","Pistons",99,91],["2006-05-22","Suns","Clippers",127,107],["2015-06-11","Warriors","Cavaliers",103,82],["2010-06-13","Celtics","Lakers",92,86],["2013-05-02","Nets","Bulls",95,92],["2008-05-18","Celtics","Cavaliers",97,92],["2003-05-27","Mavericks","Spurs",103,91],["2013-06-20","Heat","Spurs",95,88],["2013-05-27","Spurs","Grizzlies",93,86],["2011-05-22","Heat","Bulls",96,85],["2011-05-18","Heat","Bulls",85,75],["2013-05-26","Heat","Pacers",114,96],["2001-06-15","Lakers","76ers",108,96],["2004-05-27","Lakers","Timberwolves",92,85],["2007-05-31","Cavaliers","Pistons",109,107],["2003-05-19","Mavericks","Spurs",113,110],["2008-05-25","Spurs","Lakers",103,84],["2008-06-17","Celtics","Lakers",131,92],["2011-04-28","Mavericks","Trail Blazers",103,96],["2014-06-12","Spurs","Heat",107,86],["2008-05-20","Celtics","Pistons",88,79],["2000-04-27","Lakers","Kings",113,89],["1998-06-10","Bulls","Jazz",86,82],["2000-06-14","Lakers","Pacers",120,118],["2006-05-29","Heat","Pistons",89,78],["2011-04-27","Spurs","Grizzlies",110,103],["2002-05-03","Spurs","SuperSonics",101,78],["2008-05-24","Celtics","Pistons",94,80],["2000-05-27","Knicks","Pacers",98,95],["1998-05-03","Knicks","Heat",98,81],["2004-05-28","Pacers","Pistons",83,68],["2009-05-29","Lakers","Nuggets",119,92],["2004-06-13","Pistons","Lakers",88,80],["1998-05-29","Pacers","Bulls",92,89],["2005-06-19","Spurs","Pistons",96,95],["2011-05-02","Hawks","Bulls",103,95],["2000-06-04","Lakers","Trail Blazers",89,84],["2005-05-30","Suns","Spurs",111,106],["2009-05-30","Magic","Cavaliers",103,90],["2003-05-17","Mavericks","Kings",112,99],["2013-06-16","Spurs","Heat",114,104],["1999-05-10","Kings","Jazz",101,90],["2013-05-19","Spurs","Grizzlies",105,83],["2013-05-02","Warriors","Nuggets",92,88],["2007-05-29","Cavaliers","Pistons",91,87],["2014-06-10","Spurs","Heat",111,92],["2002-06-02","Lakers","Kings",112,106],["2015-06-09","Cavaliers","Warriors",96,91],["2002-05-29","Nets","Celtics",103,92],["2000-06-07","Lakers","Pacers",104,87],["1998-06-14","Bulls","Jazz",87,86],["2009-05-06","Lakers","Rockets",111,98],["1998-06-05","Bulls","Jazz",93,88],["2011-05-07","Celtics","Heat",97,81],["2004-05-26","Pistons","Pacers",85,78],["2005-06-02","Heat","Pistons",88,76],["2003-05-23","Spurs","Mavericks",96,83],["2008-05-07","Lakers","Jazz",120,110],["2015-06-16","Warriors","Cavaliers",105,97],["2003-06-13","Spurs","Nets",93,83],["2003-05-18","Nets","Pistons",76,74]]],[[[2021,27,"Rashod Bateman","Ravens"],[2006,11,"Jay Cutler","Broncos"],[2009,10,"Michael Crabtree","49ers"],[2023,23,"Jordan Addison","Vikings"],[2008,9,"Keith Rivers","Bengals"],[2018,5,"Bradley Chubb","Broncos"],[2022,7,"Evan Neal","Giants"],[2011,11,"J.J. Watt","Texans"],[2001,17,"Steve Hutchinson","Seahawks"],[2018,3,"Sam Darnold","Jets"],[2016,23,"Laquon Treadwell","Vikings"],[2021,7,"Penei Sewell","Lions"],[2003,18,"Calvin Pace","Cardinals"],[2024,17,"Dallas Turner","Vikings"],[2011,16,"Ryan Kerrigan","Washington"],[2003,29,"Nick Barnett","Packers"],[2003,16,"Troy Polamalu","Steelers"],[2013,20,"Kyle Long","Bears"],[2024,21,"Chop Robinson","Dolphins"],[2022,1,"Travon Walker","Jaguars"],[2013,24,"Bjoern Werner","Colts"],[2009,3,"Tyson Jackson","Chiefs"],[2007,18,"Leon Hall","Bengals"],[2016,9,"Leonard Floyd","Bears"],[2011,23,"Danny Watkins","Eagles"],[2008,12,"Ryan Clady","Broncos"],[2009,4,"Aaron Curry","Seahawks"],[2008,7,"Sedrick Ellis","Saints"],[2005,12,"Shawne Merriman","Chargers"],[2016,24,"William Jackson","Bengals"],[2002,11,"Dwight Freeney","Colts"],[2004,9,"Reggie Williams","Jaguars"],[2023,20,"Jaxon Smith-Njigba","Seahawks"],[2002,5,"Quentin Jammer","Chargers"],[2007,9,"Ted Ginn","Dolphins"],[2002,13,"Donte' Stallworth","Saints"],[2002,28,"Jerramy Stevens","Seahawks"],[2024,15,"Laiatu Latu","Colts"],[2021,28,"Payton Turner","Saints"],[2021,5,"Ja'Marr Chase","Bengals"],[2022,18,"Treylon Burks","Titans"],[2020,1,"Joe Burrow","Bengals"],[2011,10,"Blaine Gabbert","Jaguars"],[2009,21,"Alex Mack","Browns"],[2017,27,"TreDavious White","Bills"],[2022,11,"Chris Olave","Saints"],[2004,3,"Larry Fitzgerald","Cardinals"],[2009,9,"B.J. Raji","Packers"],[2007,5,"Levi Brown","Cardinals"],[2024,11,"Olumuyiwa Fashanu","Jets"],[2003,28,"Andre Woolfolk","Titans"],[2012,8,"Ryan Tannehill","Dolphins"],[2024,16,"Byron Murphy","Seahawks"],[2014,19,"Ja'Wuan James","Dolphins"],[2004,18,"Will Smith","Saints"],[2004,1,"Eli Manning","Chargers"],[2018,17,"Derwin James","Chargers"],[2019,30,"Deandre Baker","Giants"],[2011,8,"Jake Locker","Titans"],[2012,29,"Harrison Smith","Vikings"],[2013,4,"Lane Johnson","Eagles"],[2018,25,"Hayden Hurst","Ravens"],[2018,18,"Jaire Alexander","Packers"],[2013,26,"Datone Jones","Packers"],[2001,28,"Derrick Gibson","Raiders"],[2018,30,"Mike Hughes","Vikings"],[2003,24,"Dallas Clark","Colts"],[2014,8,"Justin Gilbert","Browns"],[2002,21,"Daniel Graham","Patriots"],[2018,28,"Terrell Edmunds","Steelers"],[2013,7,"Jonathan Cooper","Cardinals"],[2001,12,"Damione Lewis","Rams"],[2014,25,"Jason Verrett","Chargers"],[2007,2,"Calvin Johnson","Lions"],[2013,19,"Justin Pugh","Giants"],[2023,21,"Quentin Johnston","Chargers"],[2009,27,"Donald Brown","Colts"],[2010,9,"C.J. Spiller","Bills"],[2014,15,"Ryan Shazier","Steelers"],[2022,6,"Ikem Ekwonu","Panthers"],[2016,21,"Will Fuller","Texans"],[2015,6,"Leonard Williams","Jets"],[2019,3,"Quinnen Williams","Jets"],[2013,3,"Dion Jordan","Dolphins"],[2012,16,"Quinton Coples","Jets"],[2010,13,"Brandon Graham","Eagles"],[2016,26,"Paxton Lynch","Broncos"],[2006,9,"Ernie Sims","Lions"],[2023,12,"Jahmyr Gibbs","Lions"],[2019,17,"Dexter Lawrence","Giants"],[2008,11,"Leodis McKelvin","Bills"],[2006,14,"Brodrick Bunkley","Eagles"],[2002,14,"Jeremy Shockey","Giants"],[2022,17,"Zion Johnson","Chargers"],[2011,30,"Muhammad Wilkerson","Jets"],[2005,5,"Cadillac Williams","Buccaneers"],[2003,19,"Kyle Boller","Ravens"],[2021,29,"Eric Stokes","Packers"],[2012,22,"Brandon Weeden","Browns"],[2022,26,"Jermaine Johnson","Jets"],[2002,26,"Lito Sheppard","Eagles"],[2007,27,"Robert Meachem","Saints"],[2022,25,"Tyler Linderbaum","Ravens"],[2014,23,"Dee Ford","Chiefs"],[2009,1,"Matthew Stafford","Lions"],[2005,8,"Antrel Rolle","Cardinals"],[2021,14,"Alijah Vera-Tucker","Jets"],[2006,30,"Joseph Addai","Colts"],[2007,13,"Adam Carriker","Rams"],[2011,21,"Phil Taylor","Browns"],[2019,9,"Ed Oliver","Bills"],[2019,23,"Tytus Howard","Texans"],[2007,7,"Adrian Peterson","Vikings"],[2012,23,"Riley Reiff","Lions"],[2007,24,"Brandon Meriweather","Patriots"],[2001,19,"Casey Hampton","Steelers"],[2024,5,"Joe Alt","Chargers"],[2015,5,"Brandon Scherff","Washington"],[2014,4,"Sammy Watkins","Bills"],[2019,8,"T.J. Hockenson","Lions"],[2012,17,"Dre Kirkpatrick","Bengals"],[2022,8,"Drake London","Falcons"],[2019,6,"Daniel Jones","Giants"],[2024,22,"Quinyon Mitchell","Eagles"],[2021,4,"Kyle Pitts","Falcons"],[2002,18,"T.J. Duckett","Falcons"],[2021,8,"Jaycee Horn","Panthers"],[2009,12,"Knowshon Moreno","Broncos"],[2009,24,"Peria Jerry","Falcons"],[2009,23,"Michael Oher","Ravens"],[2019,28,"Jerry Tillery","Chargers"],[2020,21,"Jalen Reagor","Eagles"],[2002,15,"Albert Haynesworth","Titans"],[2008,16,"Dominique Rodgers-Cromartie","Cardinals"],[2002,6,"Ryan Sims","Chiefs"],[2008,6,"Vernon Gholston","Jets"],[2012,15,"Bruce Irvin","Seahawks"],[2008,1,"Jake Long","Dolphins"],[2006,26,"John McCargo","Bills"],[2010,15,"Jason Pierre-Paul","Giants"],[2017,15,"Malik Hooker","Colts"],[2021,19,"Jamin Davis","Washington"],[2018,20,"Frank Ragnow","Lions"],[2018,12,"Vita Vea","Buccaneers"],[2011,29,"Gabe Carimi","Bears"],[2012,26,"Whitney Mercilus","Texans"],[2012,27,"Kevin Zeitler","Bengals"],[2024,7,"JC Latham","Titans"],[2013,9,"Dee Milliner","Jets"],[2021,21,"Kwity Paye","Colts"],[2015,26,"Breshad Perriman","Ravens"],[2009,7,"Darrius Heyward-Bey","Raiders"],[2014,3,"Blake Bortles","Jaguars"],[2002,19,"Ashley Lelie","Broncos"],[2015,2,"Marcus Mariota","Titans"],[2017,11,"Marshon Lattimore","Saints"],[2004,21,"Vince Wilfork","Patriots"],[2023,30,"Nolan Smith","Eagles"],[2002,23,"Napoleon Harris","Raiders"],[2020,11,"Mekhi Becton","Jets"],[2016,18,"Ryan Kelly","Colts"],[2007,1,"JaMarcus Russell","Raiders"],[2022,5,"Kayvon Thibodeaux","Giants"],[2009,28,"Eric Wood","Bills"],[2008,27,"Antoine Cason","Chargers"],[2020,30,"Noah Igbinoghene","Dolphins"],[2009,2,"Jason Smith","Rams"],[2016,12,"Sheldon Rankins","Saints"],[2012,10,"Stephon Gilmore","Bills"],[2018,27,"Rashaad Penny","Seahawks"],[2013,11,"D.J. Fluker","Chargers"],[2021,2,"Zach Wilson","Jets"],[2014,12,"Odell Beckham","Giants"],[2022,20,"Kenny Pickett","Steelers"],[2016,7,"DeForest Buckner","49ers"],[2016,3,"Joey Bosa","Chargers"],[2005,28,"Luis Castillo","Chargers"],[2023,18,"Jack Campbell","Lions"],[2016,25,"Artie Burns","Steelers"],[2001,2,"Leonard Davis","Cardinals"],[2003,13,"Ty Warren","Patriots"],[2024,18,"Amarius Mims","Bengals"],[2021,9,"Patrick Surtain II","Broncos"],[2001,18,"Jeff Backus","Lions"],[2007,25,"Jon Beason","Panthers"],[2016,11,"Vernon Hargreaves","Buccaneers"],[2020,12,"Henry Ruggs III","Raiders"],[2023,3,"Will Anderson Jr.","Texans"],[2011,1,"Cam Newton","Panthers"],[2023,22,"Zay Flowers","Ravens"],[2017,8,"Christian McCaffrey","Panthers"],[2022,13,"Jordan Davis","Eagles"],[2005,22,"Mark Clayton","Ravens"],[2019,26,"Montez Sweat","Washington"],[2024,9,"Rome Odunze","Bears"],[2018,29,"Taven Bryan","Jaguars"],[2004,27,"Jason Babin","Texans"],[2021,15,"Mac Jones","Patriots"],[2003,14,"Michael Haynes","Bears"],[2010,17,"Mike Iupati","49ers"],[2016,2,"Carson Wentz","Eagles"],[2005,4,"Cedric Benson","Bears"],[2015,30,"Damarious Randall","Packers"],[2014,5,"Khalil Mack","Raiders"],[2022,21,"Trent McDuffie","Chiefs"],[2012,18,"Melvin Ingram","Chargers"],[2011,14,"Robert Quinn","Rams"],[2024,28,"Xavier Worthy","Chiefs"],[2012,11,"Dontari Poe","Chiefs"],[2002,22,"Bryan Thomas","Jets"],[2024,2,"Jayden Daniels","Washington"],[2022,30,"George Karlaftis","Chiefs"],[2017,9,"John Ross","Bengals"],[2006,4,"D'Brickashaw Ferguson","Jets"],[2005,30,"Heath Miller","Steelers"],[2006,17,"Chad Greenway","Vikings"],[2009,13,"Brian Orakpo","Washington"],[2003,20,"George Foster","Broncos"],[2003,6,"Johnathan Sullivan","Saints"],[2006,16,"Jason Allen","Dolphins"],[2022,29,"Cole Strange","Patriots"],[2004,15,"Michael Clayton","Buccaneers"],[2019,1,"Kyler Murray","Cardinals"],[2019,4,"Clelin Ferrell","Raiders"],[2003,26,"Kwame Harris","49ers"],[2004,23,"Marcus Tubbs","Seahawks"],[2020,16,"AJ Terrell","Falcons"],[2023,6,"Paris Johnson Jr.","Cardinals"],[2012,19,"Shea McClellin","Bears"],[2002,30,"Kendall Simmons","Steelers"],[2009,25,"Vontae Davis","Dolphins"],[2006,12,"Haloti Ngata","Ravens"],[2017,4,"Leonard Fournette","Jaguars"],[2010,11,"Anthony Davis","49ers"],[2001,4,"Justin Smith","Bengals"],[2017,6,"Jamal Adams","Jets"],[2018,16,"Tremaine Edmunds","Bills"],[2020,25,"Brandon Aiyuk","49ers"],[2008,15,"Branden Albert","Chiefs"],[2008,20,"Aqib Talib","Buccaneers"],[2001,5,"LaDainian Tomlinson","Chargers"],[2005,20,"Marcus Spears","Cowboys"],[2008,30,"Dustin Keller","Jets"],[2001,3,"Gerard Warren","Browns"],[2014,26,"Marcus Smith","Eagles"],[2013,2,"Luke Joeckel","Jaguars"],[2001,15,"Rod Gardner","Washington"],[2001,1,"Michael Vick","Falcons"],[2009,11,"Aaron Maybin","Bills"],[2003,27,"Larry Johnson","Chiefs"],[2020,10,"Jedrick Wills Jr.","Browns"],[2010,16,"Derrick Morgan","Titans"],[2019,15,"Dwayne Haskins","Washington"],[2001,29,"Ryan Pickett","Rams"],[2010,29,"Kyle Wilson","Jets"],[2011,28,"Mark Ingram","Saints"],[2018,15,"Kolton Miller","Raiders"],[2023,19,"Calijah Kancey","Buccaneers"],[2001,27,"Michael Bennett","Vikings"],[2012,7,"Mark Barron","Buccaneers"],[2007,23,"Dwayne Bowe","Chiefs"],[2003,4,"Dewayne Robertson","Jets"],[2019,19,"Jeffery Simmons","Titans"],[2004,29,"Michael Jenkins","Falcons"],[2020,17,"CeeDee Lamb","Cowboys"],[2010,6,"Russell Okung","Seahawks"],[2020,26,"Jordan Love","Packers"],[2013,21,"Tyler Eifert","Bengals"],[2006,3,"Vince Young","Titans"],[2007,6,"LaRon Landry","Washington"],[2005,7,"Troy Williamson","Vikings"],[2003,23,"Willis McGahee","Bills"],[2001,13,"Marcus Stroud","Jaguars"],[2002,8,"Roy Williams","Cowboys"],[2007,11,"Patrick Willis","49ers"],[2016,28,"Joshua Garnett","49ers"],[2023,4,"Anthony Richardson","Colts"],[2010,7,"Joe Haden","Browns"],[2017,12,"Deshaun Watson","Texans"],[2005,2,"Ronnie Brown","Dolphins"],[2018,19,"Leighton Vander Esch","Cowboys"],[2010,20,"Kareem Jackson","Texans"],[2010,25,"Tim Tebow","Broncos"],[2009,20,"Brandon Pettigrew","Lions"],[2012,14,"Michael Brockers","Rams"],[2016,16,"Taylor Decker","Lions"],[2003,7,"Byron Leftwich","Jaguars"],[2004,24,"Steven Jackson","Rams"],[2013,6,"Barkevious Mingo","Browns"],[2002,2,"Julius Peppers","Panthers"],[2024,26,"Graham Barton","Buccaneers"],[2023,25,"Dalton Kincaid","Bills"],[2023,7,"Tyree Wilson","Raiders"],[2019,27,"Johnathan Abram","Raiders"],[2023,27,"Anton Harrison","Jaguars"],[2002,17,"Phillip Buchanon","Raiders"],[2009,17,"Josh Freeman","Buccaneers"],[2014,9,"Anthony Barr","Vikings"],[2008,8,"Derrick Harvey","Jaguars"],[2013,12,"D.J. Hayden","Raiders"],[2017,2,"Mitch Trubisky","Bears"],[2011,4,"A.J. Green","Bengals"],[2002,12,"Wendell Bryant","Cardinals"],[2012,25,"Dont'a Hightower","Patriots"],[2017,22,"Charles Harris","Dolphins"],[2005,27,"Roddy White","Falcons"],[2011,18,"Corey Liuget","Chargers"],[2018,26,"Calvin Ridley","Falcons"],[2021,16,"Zaven Collins","Cardinals"],[2013,18,"Eric Reid","49ers"],[2015,4,"Amari Cooper","Raiders"],[2021,11,"Justin Fields","Bears"],[2009,26,"Clay Matthews","Packers"],[2013,25,"Xavier Rhodes","Vikings"],[2004,14,"Tommie Harris","Bears"],[2005,16,"Travis Johnson","Texans"],[2006,6,"Vernon Davis","49ers"],[2023,10,"Darnell Wright","Bears"],[2015,16,"Kevin Johnson","Texans"],[2009,19,"Jeremy Maclin","Eagles"],[2010,18,"Maurkice Pouncey","Steelers"],[2003,15,"Jerome McDougle","Eagles"],[2001,24,"Willie Middlebrooks","Broncos"],[2004,26,"Chris Perry","Bengals"],[2004,28,"Chris Gamble","Panthers"],[2008,18,"Joe Flacco","Ravens"],[2005,18,"Erasmus James","Vikings"],[2001,11,"Dan Morgan","Panthers"],[2004,17,"D.J. Williams","Broncos"],[2020,5,"Tua Tagovailoa","Dolphins"],[2007,16,"Justin Harrell","Packers"],[2015,20,"Nelson Agholor","Eagles"],[2013,16,"EJ Manuel","Bills"],[2016,22,"Josh Doctson","Washington"],[2023,24,"Deonte Banks","Giants"],[2007,20,"Aaron Ross","Giants"],[2023,26,"Mazi Smith","Cowboys"],[2001,7,"Andre Carter","49ers"],[2008,28,"Lawrence Jackson","Seahawks"],[2008,3,"Matt Ryan","Falcons"],[2013,1,"Eric Fisher","Chiefs"],[2017,24,"Gareon Conley","Raiders"],[2005,3,"Braylon Edwards","Browns"],[2011,12,"Christian Ponder","Vikings"],[2001,26,"Jamar Fletcher","Dolphins"],[2014,22,"Johnny Manziel","Browns"],[2012,13,"Michael Floyd","Cardinals"],[2020,29,"Isaiah Wilson","Titans"],[2009,22,"Percy Harvin","Vikings"],[2010,19,"Sean Weatherspoon","Falcons"],[2007,3,"Joe Thomas","Browns"],[2014,2,"Greg Robinson","Rams"],[2011,24,"Cameron Jordan","Saints"],[2020,15,"Jerry Jeudy","Broncos"],[2014,27,"Deone Bucannon","Cardinals"],[2016,20,"Darron Lee","Jets"],[2016,27,"Kenny Clark","Packers"],[2015,7,"Kevin White","Bears"],[2011,5,"Patrick Peterson","Cardinals"],[2014,1,"Jadeveon Clowney","Texans"],[2007,4,"Gaines Adams","Buccaneers"],[2014,28,"Kelvin Benjamin","Panthers"],[2011,25,"James Carpenter","Seahawks"],[2024,27,"Darius Robinson","Cardinals"],[2009,8,"Eugene Monroe","Jaguars"],[2014,24,"Darqueze Dennard","Bengals"],[2003,12,"Jimmy Kennedy","Rams"],[2008,21,"Sam Baker","Falcons"],[2022,23,"Kaiir Elam","Bills"],[2004,10,"Dunta Robinson","Texans"],[2014,11,"Taylor Lewan","Titans"],[2018,24,"D.J. Moore","Panthers"],[2001,22,"Will Allen","Giants"],[2011,2,"Von Miller","Broncos"],[2012,4,"Matt Kalil","Vikings"],[2011,22,"Anthony Castonzo","Colts"],[2021,17,"Alex Leatherwood","Raiders"],[2003,1,"Carson Palmer","Bengals"],[2022,10,"Garrett Wilson","Jets"],[2012,6,"Morris Claiborne","Cowboys"],[2015,13,"Andrus Peat","Saints"],[2006,29,"Nick Mangold","Jets"],[2020,23,"Kenneth Murray","Chargers"],[2018,1,"Baker Mayfield","Browns"],[2009,30,"Kenny Britt","Titans"],[2016,8,"Jack Conklin","Titans"],[2010,28,"Jared Odrick","Dolphins"],[2023,5,"Devon Witherspoon","Seahawks"],[2022,27,"Devin Lloyd","Jaguars"],[2024,10,"J.J. McCarthy","Vikings"],[2022,15,"Kenyon Green","Texans"],[2024,19,"Jared Verse","Rams"],[2008,4,"Darren McFadden","Raiders"],[2006,27,"DeAngelo Williams","Panthers"],[2003,22,"Rex Grossman","Bears"],[2014,14,"Kyle Fuller","Bears"],[2010,14,"Earl Thomas","Seahawks"],[2018,9,"Mike McGlinchey","49ers"],[2017,17,"Jonathan Allen","Washington"],[2024,25,"Jordan Morgan","Packers"],[2004,2,"Robert Gallery","Raiders"],[2001,23,"Deuce McAllister","Saints"],[2013,5,"Ezekiel Ansah","Lions"],[2013,27,"DeAndre Hopkins","Texans"],[2014,30,"Jimmie Ward","49ers"],[2002,25,"Charles Grant","Saints"],[2015,19,"Cameron Erving","Browns"],[2017,1,"Myles Garrett","Browns"],[2001,9,"Koren Robinson","Seahawks"],[2002,1,"David Carr","Texans"],[2006,10,"Matt Leinart","Cardinals"],[2023,2,"C.J. Stroud","Texans"],[2010,10,"Tyson Alualu","Jaguars"],[2020,13,"Tristan Wirfs","Buccaneers"],[2021,20,"Kadarius Toney","Giants"],[2023,28,"Myles Murphy","Bengals"],[2007,14,"Darrelle Revis","Jets"],[2003,3,"Andre Johnson","Texans"],[2013,30,"Alec Ogletree","Rams"],[2019,16,"Brian Burns","Panthers"],[2010,5,"Eric Berry","Chiefs"],[2019,29,"L.J. Collier","Seahawks"],[2018,6,"Quenton Nelson","Colts"],[2013,13,"Sheldon Richardson","Jets"],[2010,23,"Bryan Bulaga","Packers"],[2015,1,"Jameis Winston","Buccaneers"],[2005,19,"Alex Barron","Rams"],[2015,12,"Danny Shelton","Browns"],[2015,29,"Phillip Dorsett","Colts"],[2022,24,"Tyler Smith","Cowboys"],[2017,7,"Mike Williams","Chargers"],[2016,13,"Laremy Tunsil","Dolphins"],[2019,24,"Josh Jacobs","Raiders"],[2023,9,"Jalen Carter","Eagles"],[2024,6,"Malik Nabers","Giants"],[2004,4,"Philip Rivers","Giants"],[2007,21,"Reggie Nelson","Jaguars"],[2015,27,"Byron Jones","Cowboys"],[2008,26,"Duane Brown","Texans"],[2014,13,"Aaron Donald","Rams"],[2023,13,"Lukas Van Ness","Packers"],[2003,11,"Marcus Trufant","Seahawks"],[2004,20,"Kenechi Udeze","Vikings"],[2015,18,"Marcus Peters","Chiefs"],[2022,3,"Derek Stingley","Texans"],[2017,14,"Derek Barnett","Eagles"],[2002,16,"William Green","Browns"],[2005,13,"Jammal Brown","Saints"],[2014,29,"Dominique Easley","Patriots"],[2017,13,"Haason Reddick","Cardinals"],[2022,12,"Jameson Williams","Lions"],[2002,3,"Joey Harrington","Lions"],[2015,25,"Shaq Thompson","Panthers"],[2014,6,"Jake Matthews","Falcons"],[2004,11,"Ben Roethlisberger","Steelers"],[2019,7,"Josh Allen","Jaguars"],[2006,8,"Donte Whitner","Bills"],[2006,7,"Michael Huff","Raiders"],[2006,28,"Marcedes Lewis","Jaguars"],[2005,9,"Carlos Rogers","Washington"],[2021,6,"Jaylen Waddle","Dolphins"],[2010,8,"Rolando McClain","Raiders"],[2020,24,"Cesar Ruiz","Saints"],[2006,2,"Reggie Bush","Saints"],[2010,4,"Trent Williams","Washington"],[2004,6,"Kellen Winslow","Browns"],[2005,29,"Marlin Jackson","Colts"],[2003,9,"Kevin Williams","Vikings"],[2016,29,"Robert Nkemdiche","Cardinals"],[2008,29,"Kentwan Balmer","49ers"],[2015,28,"Laken Tomlinson","Lions"],[2013,28,"Sylvester Williams","Broncos"],[2002,29,"Marc Colombo","Bears"],[2011,13,"Nick Fairley","Lions"],[2013,8,"Tavon Austin","Rams"],[2007,19,"Michael Griffin","Titans"],[2017,20,"Garett Bolles","Broncos"],[2024,3,"Drake Maye","Patriots"],[2017,26,"Takkarist McKinley","Falcons"],[2005,24,"Aaron Rodgers","Packers"],[2007,22,"Brady Quinn","Browns"],[2015,8,"Vic Beasley","Falcons"],[2020,28,"Patrick Queen","Ravens"],[2016,6,"Ronnie Stanley","Ravens"],[2001,16,"Santana Moss","Jets"],[2006,22,"Manny Lawson","49ers"],[2001,20,"Adam Archuleta","Rams"],[2020,27,"Jordyn Brooks","Seahawks"],[2023,14,"Broderick Jones","Steelers"],[2011,20,"Adrian Clayborn","Buccaneers"],[2016,30,"Vernon Butler","Panthers"],[2009,16,"Larry English","Chargers"],[2023,1,"Bryce Young","Panthers"],[2012,9,"Luke Kuechly","Panthers"],[2022,14,"Kyle Hamilton","Ravens"],[2024,23,"Brian Thomas","Jaguars"],[2014,21,"Ha Ha Clinton-Dix","Packers"],[2005,25,"Jason Campbell","Washington"],[2014,18,"Calvin Pryor","Jets"],[2006,23,"Davin Joseph","Buccaneers"],[2011,27,"Jimmy Smith","Ravens"],[2020,7,"Derrick Brown","Panthers"],[2021,22,"Caleb Farley","Titans"],[2024,24,"Terrion Arnold","Lions"],[2004,19,"Vernon Carey","Dolphins"],[2004,12,"Jonathan Vilma","Jets"],[2013,23,"Sharrif Floyd","Vikings"],[2007,30,"Craig Davis","Chargers"],[2016,10,"Eli Apple","Giants"],[2012,5,"Justin Blackmon","Jaguars"],[2004,5,"Sean Taylor","Washington"],[2001,21,"Nate Clements","Bills"],[2017,19,"O.J. Howard","Buccaneers"],[2023,17,"Christian Gonzalez","Patriots"],[2020,20,"K'Lavon Chaisson","Jaguars"],[2008,22,"Felix Jones","Cowboys"],[2010,21,"Jermaine Gresham","Bengals"],[2008,19,"Jeff Otah","Panthers"],[2009,5,"Mark Sanchez","Jets"],[2003,17,"Bryant Johnson","Cardinals"],[2008,23,"Rashard Mendenhall","Steelers"],[2017,18,"Adoree' Jackson","Titans"],[2012,2,"Robert Griffin","Washington"],[2017,5,"Corey Davis","Titans"],[2022,16,"Jahan Dotson","Washington"],[2007,10,"Amobi Okoye","Texans"],[2020,22,"Justin Jefferson","Vikings"],[2019,25,"Marquise Brown","Ravens"],[2015,24,"D.J. Humphries","Cardinals"],[2018,23,"Isaiah Wynn","Patriots"],[2022,9,"Charles Cross","Seahawks"],[2016,14,"Karl Joseph","Raiders"],[2003,2,"Charles Rogers","Lions"],[2024,12,"Bo Nix","Broncos"],[2021,25,"Travis Etienne","Jaguars"],[2021,13,"Rashawn Slater","Chargers"],[2008,10,"Jerod Mayo","Patriots"],[2005,11,"DeMarcus Ware","Cowboys"],[2005,17,"David Pollack","Bengals"],[2018,8,"Roquan Smith","Bears"],[2019,20,"Noah Fant","Broncos"],[2002,9,"John Henderson","Jaguars"],[2016,4,"Ezekiel Elliott","Cowboys"],[2011,9,"Tyron Smith","Cowboys"],[2013,17,"Jarvis Jones","Steelers"],[2003,10,"Terrell Suggs","Ravens"],[2006,25,"Santonio Holmes","Steelers"],[2023,15,"Will McDonald IV","Jets"],[2017,21,"Jarrad Davis","Lions"],[2015,14,"DeVante Parker","Dolphins"],[2020,18,"Austin Jackson","Dolphins"],[2009,6,"Andre Smith","Bengals"],[2003,21,"Jeff Faine","Browns"],[2011,19,"Prince Amukamara","Giants"],[2015,10,"Todd Gurley","Rams"],[2019,22,"Andre Dillard","Eagles"],[2010,24,"Dez Bryant","Cowboys"],[2010,3,"Gerald McCoy","Buccaneers"],[2003,5,"Terence Newman","Cowboys"],[2008,5,"Glenn Dorsey","Chiefs"],[2019,2,"Nick Bosa","49ers"],[2021,23,"Christian Darrisaw","Vikings"],[2010,30,"Jahvid Best","Lions"],[2019,10,"Devin Bush","Steelers"],[2024,20,"Troy Fautanu","Steelers"],[2005,26,"Chris Spencer","Seahawks"],[2014,20,"Brandin Cooks","Saints"],[2015,3,"Dante Fowler","Jaguars"],[2022,22,"Quay Walker","Packers"],[2014,16,"Zack Martin","Cowboys"],[2023,8,"Bijan Robinson","Falcons"],[2006,1,"Mario Williams","Texans"],[2007,29,"Ben Grubbs","Ravens"],[2010,12,"Ryan Mathews","Chargers"],[2019,18,"Garrett Bradbury","Vikings"],[2009,14,"Malcolm Jenkins","Saints"],[2012,24,"David DeCastro","Steelers"],[2010,2,"Ndamukong Suh","Lions"],[2008,2,"Chris Long","Rams"],[2019,12,"Rashan Gary","Packers"],[2004,7,"Roy Williams","Lions"],[2010,26,"Dan Williams","Cardinals"],[2019,21,"Darnell Savage","Packers"],[2004,25,"Ahmad Carroll","Packers"],[2006,19,"Antonio Cromartie","Chargers"],[2021,26,"Greg Newsome II","Browns"],[2002,20,"Javon Walker","Packers"],[2020,9,"C.J. Henderson","Jaguars"],[2007,28,"Joe Staley","49ers"],[2005,6,"Adam Jones","Titans"],[2001,10,"Jamal Reynolds","Packers"],[2018,4,"Denzel Ward","Browns"],[2004,30,"Kevin Jones","Lions"],[2024,29,"Tyler Guyton","Cowboys"],[2012,28,"Nick Perry","Packers"],[2023,16,"Emmanuel Forbes","Washington"],[2014,17,"C.J. Mosley","Ravens"],[2008,24,"Chris Johnson","Titans"],[2002,10,"Levi Jones","Bengals"],[2021,1,"Trevor Lawrence","Jaguars"],[2016,19,"Shaq Lawson","Bills"],[2008,14,"Chris Williams","Bears"],[2021,30,"Gregory Rousseau","Bills"],[2005,23,"Fabian Washington","Raiders"],[2004,22,"J.P. Losman","Bills"],[2015,17,"Arik Armstead","49ers"],[2005,10,"Mike Williams","Lions"],[2024,30,"Nate Wiggins","Ravens"],[2018,2,"Saquon Barkley","Giants"],[2011,7,"Aldon Smith","49ers"],[2012,1,"Andrew Luck","Colts"],[2014,7,"Mike Evans","Buccaneers"],[2006,24,"Johnathan Joseph","Bengals"],[2013,15,"Kenny Vaccaro","Saints"],[2021,24,"Najee Harris","Steelers"],[2010,27,"Devin McCourty","Patriots"],[2002,4,"Mike Williams","Bills"],[2022,2,"Aidan Hutchinson","Lions"],[2018,10,"Josh Rosen","Cardinals"],[2001,6,"Richard Seymour","Patriots"],[2011,3,"Marcell Dareus","Bills"],[2006,20,"Tamba Hali","Chiefs"],[2019,5,"Devin White","Buccaneers"],[2020,19,"Damon Arnette","Raiders"],[2007,15,"Lawrence Timmons","Steelers"],[2010,22,"Demaryius Thomas","Broncos"],[2006,18,"Bobby Carpenter","Cowboys"],[2013,29,"Cordarrelle Patterson","Vikings"],[2002,24,"Ed Reed","Ravens"],[2002,7,"Bryant McKinnie","Vikings"],[2004,16,"Shawn Andrews","Eagles"],[2015,9,"Ereck Flowers","Giants"],[2011,17,"Nate Solder","Patriots"],[2024,1,"Caleb Williams","Bears"],[2009,29,"Hakeem Nicks","Giants"],[2009,15,"Brian Cushing","Texans"],[2011,26,"Jonathan Baldwin","Chiefs"],[2019,14,"Chris Lindstrom","Falcons"],[2006,15,"Tye Hill","Rams"],[2015,22,"Bud Dupree","Steelers"],[2014,10,"Eric Ebron","Lions"],[2024,4,"Marvin Harrison","Cardinals"],[2013,14,"Star Lotulelei","Panthers"],[2018,14,"Marcus Davenport","Saints"],[2003,25,"William Joseph","Giants"],[2011,6,"Julio Jones","Falcons"],[2022,28,"Devonte Wyatt","Packers"],[2018,22,"Rashaan Evans","Titans"],[2005,14,"Thomas Davis","Panthers"],[2021,12,"Micah Parsons","Cowboys"],[2022,19,"Trevor Penning","Saints"],[2012,12,"Fletcher Cox","Eagles"],[2023,29,"Bryan Bresee","Saints"],[2017,28,"Taco Charlton","Cowboys"],[2021,3,"Trey Lance","49ers"],[2007,12,"Marshawn Lynch","Bills"],[2016,15,"Corey Coleman","Browns"],[2005,1,"Alex Smith","49ers"],[2008,13,"Jonathan Stewart","Panthers"],[2010,1,"Sam Bradford","Rams"],[2011,15,"Mike Pouncey","Dolphins"],[2013,22,"Desmond Trufant","Falcons"],[2024,13,"Brock Bowers","Raiders"],[2024,8,"Michael Penix","Falcons"],[2020,3,"Jeff Okudah","Lions"],[2007,8,"Jamaal Anderson","Falcons"],[2020,4,"Andrew Thomas","Giants"],[2006,21,"Laurence Maroney","Patriots"],[2012,30,"A.J. Jenkins","49ers"],[2018,7,"Josh Allen","Bills"],[2007,26,"Anthony Spencer","Cowboys"],[2015,11,"Trae Waynes","Vikings"],[2001,25,"Freddie Mitchell","Eagles"],[2017,29,"David Njoku","Browns"],[2016,17,"Keanu Neal","Falcons"],[2015,23,"Shane Ray","Broncos"],[2018,21,"Billy Price","Bengals"],[2005,21,"Matt Jones","Jaguars"],[2013,10,"Chance Warmack","Titans"],[2023,11,"Peter Skoronski","Titans"],[2006,13,"Kamerion Wimbley","Browns"],[2017,25,"Jabrill Peppers","Browns"],[2019,11,"Jonah Williams","Bengals"],[2022,4,"Ahmad Gardner","Jets"],[2003,30,"Sammy Davis","Chargers"],[2001,14,"Kenyatta Walker","Buccaneers"],[2012,21,"Chandler Jones","Patriots"],[2001,8,"David Terrell","Bears"],[2016,5,"Jalen Ramsey","Jaguars"],[2017,16,"Marlon Humphrey","Ravens"],[2017,23,"Evan Engram","Giants"],[2008,25,"Mike Jenkins","Cowboys"],[2012,20,"Kendall Wright","Titans"],[2004,8,"DeAngelo Hall","Falcons"],[2015,21,"Cedric Ogbuehi","Bengals"],[2021,18,"Jaelan Phillips","Dolphins"],[2017,3,"Solomon Thomas","49ers"],[2020,2,"Chase Young","Washington"],[2006,5,"A.J. Hawk","Packers"],[2007,17,"Jarvis Moss","Broncos"],[2016,1,"Jared Goff","Rams"],[2008,17,"Gosder Cherilus","Lions"],[2017,10,"Patrick Mahomes","Chiefs"],[2002,27,"Mike Rumph","49ers"],[2015,15,"Melvin Gordon","Chargers"],[2009,18,"Robert Ayers","Broncos"],[2020,6,"Justin Herbert","Chargers"],[2019,13,"Christian Wilkins","Dolphins"],[2003,8,"Jordan Gross","Panthers"],[2001,30,"Reggie Wayne","Colts"],[2020,8,"Isaiah Simmons","Cardinals"],[2018,11,"Minkah Fitzpatrick","Dolphins"],[2024,14,"Taliese Fuaga","Saints"],[2020,14,"Javon Kinlaw","49ers"],[2012,3,"Trent Richardson","Browns"],[2017,30,"T.J. Watt","Steelers"],[2004,13,"Lee Evans","Bills"],[2018,13,"Da'Ron Payne","Washington"],[2021,10,"DeVonta Smith","Eagles"],[2005,15,"Derrick Johnson","Chiefs"]],[["2012-01-14","Patriots","Broncos",45,10],["2019-01-13","Saints","Eagles",20,14],["2008-01-05","Jaguars","Steelers",31,29],["2018-01-13","Patriots","Titans",35,14],["2014-01-12","Broncos","Chargers",24,17],["2023-01-15","Bills","Dolphins",34,31],["2010-01-16","Colts","Ravens",20,3],["2017-01-15","Packers","Cowboys",34,31],["2019-01-06","Eagles","Bears",16,15],["2022-02-13","Rams","Bengals",23,20],["2006-01-22","Seahawks","Panthers",34,14],["2002-01-13","Packers","49ers",25,15],["2023-01-15","Bengals","Ravens",24,17],["2014-02-02","Seahawks","Broncos",43,8],["2008-01-13","Giants","Cowboys",21,17],["2017-01-22","Patriots","Steelers",36,17],["2000-01-30","Rams","Titans",23,16],["2009-01-18","Steelers","Ravens",23,14],["2025-01-26","Chiefs","Bills",32,29],["2019-01-05","Colts","Texans",21,7],["2022-01-23","Rams","Buccaneers",30,27],["2014-01-05","49ers","Packers",23,20],["2018-01-07","Jaguars","Bills",10,3],["2021-01-09","Rams","Seahawks",30,20],["2013-02-03","Ravens","49ers",34,31],["2016-01-24","Panthers","Cardinals",49,15],["2003-01-19","Buccaneers","Eagles",27,10],["2012-01-07","Texans","Bengals",31,10],["2004-02-01","Patriots","Panthers",32,29],["2009-01-03","Chargers","Colts",23,17],["2017-01-15","Steelers","Chiefs",18,16],["2024-01-28","49ers","Lions",34,31],["2023-01-22","49ers","Cowboys",19,12],["2014-01-19","Broncos","Patriots",26,16],["2016-01-16","Cardinals","Packers",26,20],["2006-01-22","Steelers","Broncos",34,17],["2018-01-14","Jaguars","Steelers",45,42],["2018-01-14","Vikings","Saints",29,24],["2020-01-05","Seahawks","Eagles",17,9],["2018-01-06","Titans","Chiefs",22,21],["2020-01-05","Vikings","Saints",26,20],["2025-01-26","Eagles","Washington",55,23],["2022-01-15","Bills","Patriots",47,17],["2011-01-23","Packers","Bears",21,14],["2017-01-22","Falcons","Packers",44,21],["2011-01-16","Jets","Patriots",28,21],["2015-01-03","Panthers","Cardinals",27,16],["2000-01-23","Rams","Buccaneers",11,6],["2017-01-07","Texans","Raiders",27,14],["2023-01-29","Eagles","49ers",31,7],["2019-10-27","Lions","Giants",31,26],["2019-01-06","Chargers","Ravens",23,17],["2024-01-13","Texans","Browns",45,14],["2012-01-22","Patriots","Ravens",23,20],["2004-01-11","Eagles","Packers",20,17],["2018-01-13","Eagles","Falcons",15,10],["2006-01-14","Broncos","Patriots",27,13],["2010-01-17","Vikings","Cowboys",34,3],["2005-02-06","Patriots","Eagles",24,21],["2015-01-04","Colts","Bengals",26,10],["2014-01-04","Colts","Chiefs",45,44],["2021-01-24","Buccaneers","Packers",31,26],["2010-01-09","Jets","Bengals",24,14],["2003-01-26","Buccaneers","Raiders",48,21],["2013-01-12","Ravens","Broncos",38,35],["2005-01-08","Jets","Chargers",20,17],["2021-02-07","Buccaneers","Chiefs",31,9],["2003-01-12","Buccaneers","49ers",31,6],["2023-01-22","Bengals","Bills",27,10],["2003-01-11","Eagles","Falcons",20,6],["2008-02-03","Giants","Patriots",17,14],["2000-01-23","Titans","Jaguars",33,14],["2014-01-19","Seahawks","49ers",23,17],["2018-02-04","Eagles","Patriots",41,33],["2006-01-08","Panthers","Giants",23,0],["2002-01-20","Rams","Packers",45,17],["2019-01-20","Rams","Saints",26,23],["2023-01-15","Giants","Vikings",31,24],["2006-01-08","Steelers","Bengals",31,17],["2003-01-19","Raiders","Titans",41,24],["2019-01-12","Rams","Cowboys",30,22],["2009-01-04","Eagles","Vikings",26,14],["2015-01-10","Patriots","Ravens",35,31],["2023-01-21","Eagles","Giants",38,7],["2000-01-15","Jaguars","Dolphins",62,7],["2025-01-18","Chiefs","Texans",23,14],["2013-01-20","Ravens","Patriots",28,13],["2007-01-06","Seahawks","Cowboys",21,20],["2004-01-04","Packers","Seahawks",33,27],["2011-01-15","Packers","Falcons",48,21],["2009-01-10","Ravens","Titans",13,10],["2009-01-11","Eagles","Giants",23,11],["2008-01-20","Giants","Packers",23,20],["2001-01-14","Ravens","Raiders",16,3],["2021-01-09","Buccaneers","Washington",31,23],["2015-01-11","Colts","Broncos",24,13],["2020-02-02","Chiefs","49ers",31,20],["2015-01-10","Seahawks","Panthers",31,17],["2023-01-14","49ers","Seahawks",41,23],["2004-01-10","Panthers","Rams",29,23],["2008-01-06","Giants","Buccaneers",24,14],["2013-01-13","Patriots","Texans",41,28],["2010-01-24","Saints","Vikings",31,28],["2019-01-13","Patriots","Chargers",41,28],["2021-01-09","Bills","Colts",27,24],["2022-11-20","Eagles","Colts",17,16],["2000-01-09","Dolphins","Seahawks",20,17],["2013-01-06","Ravens","Colts",24,9],["2012-01-08","Broncos","Steelers",29,23],["2016-01-10","Seahawks","Vikings",10,9],["2002-01-19","Eagles","Bears",33,19],["2025-01-18","Washington","Lions",45,31],["2011-01-08","Jets","Colts",17,16],["2003-01-04","Falcons","Packers",27,7],["2020-01-11","49ers","Vikings",27,10],["2023-01-16","Cowboys","Buccaneers",31,14],["2007-01-14","Bears","Seahawks",27,24],["2013-01-05","Texans","Bengals",19,13],["2005-01-23","Eagles","Falcons",27,10],["2002-01-27","Rams","Eagles",29,24],["2018-01-21","Eagles","Vikings",38,7],["2006-01-14","Seahawks","Washington",20,10],["2022-01-30","Rams","49ers",20,17],["2012-01-15","Giants","Packers",37,20],["2009-01-11","Steelers","Chargers",35,24],["2020-12-10","Rams","Patriots",24,3],["2010-01-17","Jets","Chargers",17,14],["2016-01-17","Panthers","Seahawks",31,24],["2005-01-08","Rams","Seahawks",27,20],["2007-01-07","Patriots","Jets",37,16],["2000-01-16","Rams","Vikings",49,37],["2013-01-05","Packers","Vikings",24,10],["2014-01-11","Patriots","Colts",43,22],["2024-01-15","Buccaneers","Eagles",32,9],["2022-01-23","Chiefs","Bills",42,36],["2004-01-04","Colts","Broncos",41,10],["2003-01-11","Titans","Steelers",34,31],["2017-01-14","Patriots","Texans",34,16],["2024-01-20","Ravens","Texans",34,10],["2024-01-21","Chiefs","Bills",27,24],["2011-02-06","Packers","Steelers",31,25],["2019-01-20","Patriots","Chiefs",37,31],["2013-01-06","Seahawks","Washington",24,14],["2015-02-01","Patriots","Seahawks",28,24],["2015-01-11","Packers","Cowboys",26,21],["2011-01-08","Seahawks","Saints",41,36],["2000-12-31","Ravens","Broncos",21,3],["2004-01-10","Patriots","Titans",17,14],["2021-01-16","Bills","Ravens",17,3],["2009-02-01","Steelers","Cardinals",27,23],["2006-01-15","Steelers","Colts",21,18],["2002-02-03","Patriots","Rams",20,17],["2007-01-07","Eagles","Giants",23,20],["2001-01-06","Vikings","Saints",34,16],["2016-01-10","Packers","Washington",35,18],["2002-01-12","Raiders","Jets",38,24],["2024-01-13","Chiefs","Dolphins",26,7],["2020-01-12","Chiefs","Texans",51,31],["2007-01-13","Saints","Eagles",27,24],["2000-01-16","Titans","Colts",19,16],["2018-01-21","Patriots","Jaguars",24,20],["2003-09-07","Vikings","Packers",30,25],["2001-01-06","Raiders","Dolphins",27,0],["2024-01-28","Chiefs","Ravens",17,10],["2020-01-04","Texans","Bills",22,19],["2021-01-10","Saints","Bears",21,9],["2020-01-12","Packers","Seahawks",28,23],["2015-01-03","Ravens","Steelers",30,17],["2021-01-10","Browns","Steelers",48,37],["2023-01-21","Chiefs","Jaguars",27,20],["2020-01-04","Titans","Patriots",20,13],["2005-01-16","Eagles","Vikings",27,14],["2007-01-14","Patriots","Chargers",24,21],["2022-01-22","49ers","Packers",13,10],["2002-01-27","Patriots","Steelers",24,17],["2025-02-09","Eagles","Chiefs",40,22],["2012-01-07","Saints","Lions",45,28],["2007-02-04","Colts","Bears",29,17],["2000-12-30","Saints","Rams",31,28],["2003-01-05","Steelers","Browns",36,33],["2022-01-22","Bengals","Titans",19,16],["2008-01-12","Packers","Seahawks",42,20],["2005-01-09","Vikings","Packers",31,17],["2021-01-17","Chiefs","Browns",22,17],["2016-01-09","Chiefs","Texans",30,0],["2010-01-24","Colts","Jets",30,17],["2017-01-08","Packers","Giants",38,13],["2002-01-12","Eagles","Buccaneers",31,9],["2007-01-21","Bears","Saints",39,14],["2024-02-11","Chiefs","49ers",25,22],["2014-01-05","Chargers","Bengals",27,10],["2007-01-06","Colts","Chiefs",23,8],["2014-01-11","Seahawks","Saints",23,15],["2011-01-09","Packers","Eagles",21,16],["2020-01-11","Titans","Ravens",28,12],["2019-01-12","Chiefs","Colts",31,13],["2010-01-09","Cowboys","Eagles",34,14],["2010-01-10","Ravens","Patriots",33,14],["2001-01-07","Ravens","Titans",24,10],["2020-01-19","49ers","Packers",37,20],["2024-01-21","Lions","Buccaneers",31,23],["2012-01-08","Giants","Falcons",24,2],["2023-02-12","Chiefs","Eagles",38,35],["2025-01-12","Eagles","Packers",22,10],["2005-01-15","Falcons","Rams",47,17],["2017-02-05","Patriots","Falcons",34,28],["2021-01-10","Ravens","Titans",20,13],["2015-01-18","Seahawks","Packers",28,22],["2019-02-03","Patriots","Rams",13,3],["2017-01-14","Falcons","Seahawks",36,20],["2016-01-09","Steelers","Bengals",18,16],["2006-02-05","Steelers","Seahawks",21,10],["2006-01-15","Panthers","Bears",29,21],["2024-01-20","49ers","Packers",24,21],["2025-01-11","Ravens","Steelers",28,14],["2006-01-07","Washington","Buccaneers",17,10],["2024-01-14","Lions","Rams",24,23],["2002-01-19","Patriots","Raiders",16,13],["2025-01-11","Texans","Chargers",32,12],["2001-01-07","Giants","Eagles",20,10],["2025-01-13","Rams","Vikings",27,9],["2003-01-12","Raiders","Jets",30,10],["2005-01-23","Patriots","Steelers",41,27],["2005-01-15","Steelers","Jets",20,17],["2012-01-14","49ers","Saints",36,32],["2002-01-13","Ravens","Dolphins",20,3],["2019-01-05","Cowboys","Seahawks",24,22],["2025-01-19","Eagles","Rams",28,22],["2008-01-20","Patriots","Chargers",21,12],["2018-01-07","Saints","Panthers",31,26],["2004-01-03","Panthers","Cowboys",29,10],["2010-01-10","Cardinals","Packers",51,45],["2017-01-07","Seahawks","Lions",26,6],["2009-01-18","Cardinals","Eagles",32,25],["2022-01-30","Bengals","Chiefs",27,24],["2011-01-23","Steelers","Jets",24,19],["2023-01-29","Chiefs","Bengals",23,20],["2004-01-11","Colts","Chiefs",38,31],["2000-01-15","Buccaneers","Washington",14,13],["2008-01-13","Chargers","Colts",28,24],["2012-01-22","Giants","49ers",20,17],["2008-01-05","Seahawks","Washington",35,14],["2011-01-15","Steelers","Ravens",31,24],["2011-01-09","Ravens","Chiefs",30,7],["2024-01-14","Packers","Cowboys",48,32],["2015-01-18","Patriots","Colts",45,7],["2016-02-07","Broncos","Panthers",24,10],["2007-01-13","Colts","Ravens",15,6],["2012-01-15","Ravens","Texans",20,13],["2009-01-04","Ravens","Dolphins",27,9],["2008-01-12","Patriots","Jaguars",31,20],["2009-01-03","Cardinals","Falcons",30,24],["2025-01-12","Washington","Buccaneers",23,20],["2012-02-05","Giants","Patriots",21,17],["2000-01-08","Titans","Bills",22,16],["2008-01-06","Chargers","Titans",17,6],["2011-01-16","Bears","Seahawks",35,24],["2021-01-16","Packers","Rams",32,18],["2022-01-15","Bengals","Raiders",26,19],["2023-01-14","Jaguars","Chargers",31,30],["2004-01-03","Titans","Ravens",20,17],["2022-01-16","Buccaneers","Eagles",31,15],["2014-01-12","49ers","Panthers",23,10],["2000-01-08","Washington","Lions",27,13],["2015-01-04","Cowboys","Lions",24,20],["2025-01-19","Bills","Ravens",27,25],["2003-01-04","Jets","Colts",41,0],["2016-01-16","Patriots","Chiefs",27,20],["2016-01-24","Broncos","Patriots",20,18],["2013-01-12","49ers","Packers",45,31],["2001-01-28","Ravens","Giants",34,7],["2006-01-07","Patriots","Jaguars",28,3],["2014-01-04","Saints","Eagles",26,24],["2000-12-30","Dolphins","Colts",23,17],["2004-01-18","Patriots","Colts",24,14],["2000-12-31","Eagles","Buccaneers",21,3],["2002-01-20","Steelers","Ravens",27,10],["2016-01-17","Broncos","Steelers",23,16],["2021-01-17","Buccaneers","Saints",30,20],["2020-01-19","Chiefs","Titans",35,24],["2010-02-07","Saints","Colts",31,17],["2000-01-09","Vikings","Cowboys",27,10],["2021-01-24","Chiefs","Bills",38,24],["2022-01-16","Chiefs","Steelers",42,21],["2013-01-20","49ers","Falcons",28,24],["2022-01-17","Rams","Cardinals",34,11],["2005-01-16","Patriots","Colts",20,3],["2017-01-08","Steelers","Dolphins",30,12],["2007-01-21","Colts","Patriots",38,34],["2003-01-05","49ers","Giants",39,38],["2022-01-16","49ers","Cowboys",23,17],["2009-01-10","Cardinals","Panthers",33,13],["2010-01-16","Saints","Cardinals",45,14],["2001-01-14","Giants","Vikings",41,0],["2025-01-12","Bills","Broncos",31,7],["2024-01-15","Bills","Steelers",31,17],["2004-01-18","Panthers","Eagles",14,3],["2013-01-13","Falcons","Seahawks",30,28],["2018-01-06","Falcons","Rams",26,13],["2005-01-09","Colts","Broncos",49,24]]]]
 function questionBank(){
  const [draft,games]=historyData[+fb],groups=[[],[],[],[]]
  const choices=(a,others)=>[String(a),...mix([...new Set(others.map(String))].filter(v=>v!==String(a))).slice(0,3)]
  const numbers=n=>choices(n,[-4,-3,-2,-1,1,2,3,4].map(d=>n+d).filter(x=>x>0))
  const years=[...new Set(draft.map(r=>r[0]))],names=draft.map(r=>r[2]),teamsUsed=[...new Set(draft.map(r=>r[3]))]
  draft.forEach(([year,pick,name,team],i)=>{
   const same=draft.filter(r=>r[0]===year)
   const row=[
    ()=>['Who went No. '+pick+' overall in the '+year+' '+league+' draft?',...choices(name,same.map(r=>r[2]))],
    ()=>['Which franchise is credited with drafting '+name+' in '+year+' (original pick)?',...choices(team,teamsUsed)],
    ()=>['In which year did the '+team+' draft '+name+' at No. '+pick+'?',...choices(year,years.filter(y=>Math.abs(year-y)<6))],
    ()=>['Where did '+name+' go overall in the '+year+' draft?',...choices(pick,same.map(r=>r[1]))],
    ()=>{
     const later=same.filter(r=>r[1]>pick)
     return later.length>=3?['Which of these four went earliest in '+year+'? The first was pick No. '+pick+'.',...choices(name,later.map(r=>r[2]))]:['Who went No. '+pick+' overall in the '+year+' '+league+' draft?',...choices(name,same.map(r=>r[2]))]
    },
    ()=>['Who did the '+team+' take with the No. '+pick+' pick in '+year+'?',...choices(name,names)]
   ][i%6]()
   groups[0].push(row)
  })
  const sides=[...new Set(games.flatMap(g=>g.slice(1,3)))]
  const fmt=new Intl.DateTimeFormat('en-US',{month:'short',day:'numeric',year:'numeric',timeZone:'UTC'})
  games.forEach(([iso,w,l,a,b],i)=>{
   const date=fmt.format(new Date(iso)),score=a+'–'+b
   groups[1].push([
    ()=>['Who beat the '+l+' '+score+' on '+date+'?',...choices(w,sides.filter(t=>t!==l))],
    ()=>['The '+w+' won '+score+' on '+date+'. Who did they face?',...choices(l,sides.filter(t=>t!==w))],
    ()=>['What was the margin in the '+w+' win over the '+l+' on '+date+'?',...numbers(a-b)],
    ()=>['The '+l+' scored '+b+' against the '+w+' on '+date+'. How many points did the winning team score?',...choices(a,[a+1,a+3,a+6,a+7,a-3,a-6].filter(x=>x>b))]
   ][i%4]())
  })
  const codes=teams(),rows=pool(),counts=new Map()
  for(const p of rows)counts.set(p.n,(counts.get(p.n)||0)+1)
  const stacks=codes.map(t=>rows.filter(p=>p.t===t&&counts.get(p.n)===1))
  const stamp=fb?activeDate:'2026–27'
  for(let i=0;i<rows.length&&groups[2].length<300;i++){
   const p=stacks[i%codes.length][Math.floor(i/codes.length)]
   if(!p)continue
   const group=groups[2]
   const positions=rows.filter(q=>q.t!==p.t&&q.pos===p.pos)
   const teamsInPlay=new Set(positions.map(q=>full(q.t)))
   if(i%3===0)group.push(['Which '+league+' team lists '+p.n+' in the '+stamp+' site roster?',...choices(full(p.t),teamsInPlay.size>=3?[...teamsInPlay]:codes.map(full))])
   else if(i%3===1&&p.pos&&p.pos!=='—')group.push(['What position is listed for '+p.n+' on the '+stamp+' '+full(p.t)+' roster?',...choices(p.pos,rows.map(q=>q.pos).filter(v=>v&&v!=='—'))])
   else {
    const peers=stacks[i%codes.length].filter(q=>q.n!==p.n)
    const teammate=peers[0]
    group.push(['On the '+stamp+' site roster, which team lists both '+teammate.n+' and '+p.n+'?',...choices(full(p.t),codes.map(full))])
   }
  }
  groups[3]=trivia
  return groups
 }
 // Film facts drawn from prust/wikipedia-movie-data and lupillow/AcademyAwards.
 const ticket=document.querySelector('#home .movieTicket')
 if(ticket){
  ticket.id='endCredit'
  const css=document.createElement('style')
  css.textContent=`
  #home #endCredit{scroll-margin-top:14px}
  #home #movieStrip{display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:14px;padding:26px 22px;margin:10px 0 20px;border-radius:12px;color:white;background:repeating-linear-gradient(90deg,#f9dfaf73 0 10px,transparent 10px 20px) 0 6px/100% 5px no-repeat,repeating-linear-gradient(90deg,#f9dfaf73 0 10px,transparent 10px 20px) 0 calc(100% - 6px)/100% 5px no-repeat,linear-gradient(110deg,#2d0c22,#861d35 70%,#361439);border:1px solid #e9b77c}
  #home #movieStrip small{color:#ffda90}
  #home #movieStrip h2{font:italic 950 clamp(24px,3vw,39px)/1.1 system-ui;margin:4px 0}
  #home #movieStrip p{margin:4px 0;font-size:15px;color:#ffebe3}
  #movieStart{background:#ffda90;color:#340e22;border:0;border-radius:9px;padding:14px 18px;font:bold 16px system-ui;cursor:pointer}
  #nrPlay[data-movie] .nrTop{background:linear-gradient(110deg,#3e102b,#801c3d)}
  #nrPlay[data-movie] .nrTop small,#nrPlay[data-movie] small{color:#ffdc94}
  #nrPlay[data-movie] .nrBody{background:linear-gradient(120deg,#28152a,#121024)}
  #nrPlay[data-movie] .nrPrimary{background:#ffdb97;color:#25131b}
  @media(max-width:540px){#movieStart{width:100%}}
  `
  document.head.append(css)
  ticket.insertAdjacentHTML('afterend','<section id="movieStrip"><div><small>End Credit Takes · 1,500 questions</small><h2>MOVIE TRIVIA</h2><p>Five questions on casts, directors and Oscar history.</p></div><button type="button" id="movieStart">Play movie trivia ▶</button></section>')
  const movieBtn=document.getElementById('movieStart')
  const jump=()=>{ticket.scrollIntoView({block:'start',behavior:'instant'});movieBtn.focus({preventScroll:true})}
  const nav=document.createElement('a')
  nav.href='./football.html?movies=1#home';nav.textContent='Movies';nav.style.color='#ffdb97'
  nav.onclick=e=>{if(!e.metaKey&&!e.ctrlKey){e.preventDefault();jump()}}
  top.querySelector('[data-about]').before(nav)
  if(qs.has('movies')&&location.hash==='#home')window.addEventListener('load',()=>requestAnimationFrame(()=>requestAnimationFrame(jump)),{once:true})
  let library
  movieBtn.onclick=async()=>{
   dialog.setAttribute('data-movie','')
   dialog.setAttribute('aria-label','End Credit Takes movie trivia')
   dialog.querySelector('.nrTop small').textContent='END CREDIT TAKES'
   dialog.style.setProperty('--nrTint','#ffda90')
   dialog.showModal()
   draw('<h2>Movie trivia</h2><p>Loading your round…</p>')
   try{
    if(!library){
     const r=await fetch('./movie-trivia.json',{signal:AbortSignal.timeout(15000)})
     if(!r.ok)throw Error()
     const rows=await r.json()
     if(rows.length!==4||rows.flat().length!==1500||!rows.flat().every(x=>Array.isArray(x)&&x.length===5))throw Error()
     library=rows
    }
    if(dialog.open&&dialog.hasAttribute('data-movie'))quiz(library)
   }catch{
    if(dialog.open&&dialog.hasAttribute('data-movie'))draw('<h2>Movie trivia</h2><p>Could not load the film questions. Close and try again when connected.</p>')
   }
  }
  dialog.addEventListener('close',()=>{
   if(!dialog.hasAttribute('data-movie'))return
   dialog.removeAttribute('data-movie')
   dialog.querySelector('.nrTop small').textContent='THE FULL SCOPE / '+league
   dialog.setAttribute('aria-label',league+' games')
   dialog.style.setProperty('--nrTint',fb?'#72ffdf':'#ffb37b')
   if(qs.has('movies')){const u=new URL(location.href);u.searchParams.delete('movies');history.replaceState(history.state,'',u)}
  })
 }
 const memory=new Map()
 function quiz(movies=null){
  const league=movies?'Movie':fb?'NFL':'NBA'
  const logKey='scopePlayed3'+league
  const answered=memory.get(logKey)||new Set(get(logKey)||[])
  memory.set(logKey,answered)
  dialog.dataset.mode='trivia'
  const groups=movies?movies.map(a=>a.slice()):questionBank(),answers=[],round=[]
  const custom=(window.scopeExtraQuestions||[]).filter(p=>movies?p.channel==='Movies':p.channel===league||p.channel==='Both').map(p=>[p.title,...p.choices])
  groups[3].push(...custom)
  const total=groups.flat().length
  const labels=movies?['Cast call','Acting nominees','Directors','Oscar winners']:['Draft history','Game archive','Roster IQ','Rules & legends']
  const left=groups.map(g=>mix(g.filter(q=>!answered.has(q[0]))))
  function take(k){if(left[k].length)round.push([k,left[k].pop()])}
  const fresh=left[3].findIndex(q=>custom.includes(q))
  if(fresh>=0)round.push([3,left[3].splice(fresh,1)[0]])
  for(const k of mix([0,1,2,3]))take(k)
  while(round.length<5){
   if(left.every(g=>!g.length)){
    answered.clear()
    groups.forEach((g,k)=>left[k]=mix(g.filter(q=>!round.some(r=>r[1][0]===q[0]))))
   }
   for(const k of mix([0,1,2,3]))if(round.length<5)take(k)
  }
  let score=0
  function ask(i){
   const [category,[question,correct,...others]]=round[i],options=mix([correct,...others])
   draw('<small>'+labels[category]+' · '+(i+1)+' / 5 · '+score+' correct</small><h2>'+league+' trivia</h2><small>'+total.toLocaleString('en-US')+' questions</small><progress max="5" value="'+i+'"></progress><h3>'+enc(question)+'</h3><div class="nrGrid">'+options.map((v,j)=>btn('A'+j,enc(v))).join('')+'</div><div id="nrAnswer" role="status"></div>')
   options.forEach((v,j)=>el('A'+j).dataset.key='ABCD'[j])
   options.forEach((v,j)=>el('A'+j).onclick=()=>{
    answered.add(question);save(logKey,[...answered]);const hit=v===correct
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
   draw('<small>'+league+' trivia'+(saved?' · Device best '+best+'/5':'')+'</small><h2>'+score+' / 5 · '+(score===5?'Perfect round!':score>=3?'Strong finish':'Back to practice')+'</h2>'+btn('Again','Play again',true)+btn('Build',movies?'Back to End Credit Takes':'Nick’s Rebuild')+answers.map(([q,a,v])=>'<div class="nrBox"><small>'+(a===v?'Correct':'Missed')+'</small>'+enc(q)+'<br><b>'+enc(a)+'</b>'+(a===v?'':'<br>Your pick · '+enc(v))+'</div>').join(''))
   el('Again').onclick=()=>quiz(movies);el('Build').onclick=()=>movies?dialog.close():rebuild()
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
   a.insertAdjacentHTML('afterbegin',mark(mode==='trivia'));bar.append(a)
  }
  ;(document.querySelector('.fsRail')||actions).after(bar)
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

;(()=>{
 const home=document.getElementById('home')
 const make=(tag,text,cls)=>{const e=document.createElement(tag);if(text)e.textContent=text;if(cls)e.className=cls;return e}
 const good=x=>typeof x==='string'&&/^https:\/\//i.test(x)
 const external=(url,title)=>{
  const a=make('a',title);a.href=url;a.target='_blank';a.rel='noopener noreferrer';return a
 }
 if(home){
  const gate=make('a','Staff sign in');gate.href='./admin.html'
  home.querySelector('.bottom .links')?.append(gate)
 }
 const style=make('style')
 style.textContent=`
 #home .editorial{margin:14px 0;padding:18px;background:linear-gradient(115deg,#11273d,#211931);border:1px solid #4e5981;border-left:4px solid #fc7495;border-radius:14px}
 #home .editorial .tile{display:block;border:0;border-radius:0;padding:10px 0;background:none;color:white;text-align:left;cursor:pointer}
 #home .editorial .tile+.tile{border-top:1px solid #ffffff30}
 #home .editorial b{font:850 20px system-ui;display:block}
 #home .editorial img{max-height:145px;width:auto;max-width:100%;object-fit:contain}
 #home a.tile{cursor:pointer;overflow-wrap:anywhere}
 #home .shelf .tile b{display:block;font:700 15px system-ui}
 #scopeReader{max-height:88dvh;width:min(680px,94vw);padding:22px;box-sizing:border-box;border:1px solid #43708b;border-radius:15px;background:#0c192c;color:white;overflow:auto;overflow-wrap:anywhere}
 #scopeReader::backdrop{background:#020818cc;backdrop-filter:blur(6px)}
 #scopeReader p{white-space:pre-wrap;font:17px/1.65 system-ui;color:#e4ecfa}
 #scopeReader h2{font:850 clamp(25px,4vw,36px)/1.18 system-ui}
 #scopeReader img{display:block;max-width:100%;max-height:440px;margin:12px auto}
 #scopeReader a,#scopeReader button{display:inline-block;font:bold 15px system-ui;background:#81f7df;color:#081729;border:none;border-radius:8px;padding:12px;margin:5px;cursor:pointer}
 `
 document.head.append(style)
 const reader=make('dialog');reader.id='scopeReader';reader.setAttribute('aria-label','The Full Scope reader');document.body.append(reader)
 function image(src){
  const img=make('img');img.src=src;img.alt='';img.loading='lazy';img.referrerPolicy='no-referrer';img.onerror=()=>img.remove();return img
 }
 function open(p){
  const close=make('button','Close ×');close.onclick=()=>reader.close()
  reader.replaceChildren(close,make('h2',p.title),make('small',p.label||p.channel))
  if(good(p.cover))reader.append(image(p.cover))
  if(p.body)reader.append(make('p',p.body))
  if(good(p.pdf))reader.append(external(p.pdf,'Read PDF ↗'))
  if(good(p.link))reader.append(external(p.link,p.kind==='Rebuild'?'Play this rebuild ↗':'Open link ↗'))
  reader.showModal();reader.scrollTop=0
 }
 function tile(p){
  const a=make('a','','tile'),direct=!p.body&&(good(p.link)||good(p.pdf))
  a.href=direct?p.link||p.pdf:'./football.html?read='+p.id+'#home'
  if(direct){a.target='_blank';a.rel='noopener noreferrer'}
  else a.onclick=e=>{if(!e.metaKey&&!e.ctrlKey){e.preventDefault();open(p)}}
  if(good(p.cover))a.append(image(p.cover))
  a.append(make('small',p.label||p.channel+' · '+p.kind),make('b',p.title+' →'))
  return a
 }
 function populate(pages){
  window.scopeExtraQuestions=pages.filter(p=>p.kind==='Trivia')
  if(!home)return
  const articles=pages.filter(p=>p.kind==='Article'&&p.channel!=='Movies')
  const editions=pages.filter(p=>p.kind==='Magazine')
  const stories=home.querySelector('.stories'),shelf=home.querySelector('.shelf')
  if(!stories||!shelf)return
  stories.replaceChildren(...articles.map(tile));shelf.replaceChildren(...editions.map(tile))
  stories.parentElement.hidden=!articles.length
  const featured=home.querySelector('#nickFeature')
  if(featured){
   featured.replaceChildren()
   if(articles.length){const a=tile(articles[0]);a.querySelector('img')?.remove();a.className='';featured.append(a)}
  }
  home.querySelectorAll('.editorial').forEach(x=>x.remove())
  function place(anchor,group,before=false){
   if(!anchor||!group.length)return
   const section=make('section','','editorial')
   for(const p of group)section.append(tile(p))
   if(before)anchor.before(section);else anchor.after(section)
  }
  place(home.querySelector('.nrShelf'),pages.filter(p=>p.kind==='Banner'))
  place(home.querySelector('#nickCorner'),pages.filter(p=>['Prediction','Ranking','Rebuild'].includes(p.kind)&&p.channel!=='Movies'))
  place(home.querySelector('#movieStrip'),pages.filter(p=>p.channel==='Movies'&&!['Trivia','Magazine','Banner'].includes(p.kind)))
  const id=new URLSearchParams(location.search).get('read')
  const wanted=pages.find(p=>p.id===id&&p.kind!=='Trivia')
  if(wanted&&!reader.open&&reader.dataset.read!==id){reader.dataset.read=id;open(wanted)}
 }
 async function sync(){
  try{
   const r=await fetch('https://ttgtgkurnnfimdwaknsb.supabase.co/functions/v1/scope-studio',{cache:'no-store',credentials:'omit',signal:AbortSignal.timeout(15000)})
   if(r.ok){const pages=await r.json();if(Array.isArray(pages))populate(pages)}
  }catch{}
 }
 sync()
 setInterval(()=>{if(!document.hidden)sync()},1800000)
 document.addEventListener('visibilitychange',()=>{if(!document.hidden)sync()})
})()


;(()=>{
const banks={"NBA":[["Practice?","Allen Iverson","2002","Philadelphia 76ers","2001 MVP","https://6abc.com/post/15th-anniversary-of-allen-iversons-practice-rant/1964717/"],["Ball don't lie.","Rasheed Wallace","2000s","Detroit Pistons","Power forward","https://www.clickondetroit.com/sports/2018/04/10/rasheed-wallace-says-2004-pistons-would-crush-todays-best-nba-teams/"],["I'm back.","Michael Jordan","1995","Chicago Bulls","Six championships","https://cdn-uat.nba.com/news/legendary-moments-michael-jordan-returns-nba-1995"],["Anything is possible!","Kevin Garnett","2008","Boston Celtics","Power forward","https://www.nba.com/celtics/news/sidebar/misc-20220312-kevin-garnetts-top-5-performances-green"],["Not one, not two, not three...","LeBron James","2010","Miami Heat","Four-time MVP","https://www.cbssports.com/nba/news/dwyane-wade-still-regrets-lebron-james-infamous-not-one-not-two-championships-promise-with-miami-heat/"],["The ceiling is the roof.","Michael Jordan","2017","North Carolina","Six-time NBA champion","https://www.wral.com/archive/16565819/"],["The mailman doesn't deliver on Sundays.","Scottie Pippen","1997","NBA Finals","Chicago Bulls","https://bleacherreport.com/articles/2891884-scottie-pippen-reflects-on-famous-trash-talk-to-karl-malone-during-1997-finals"],["Don't ever underestimate the heart of a champion.","Rudy Tomjanovich","1995","Houston Rockets","Head coach","https://www.nba.com/news/qa-rudy-tomjanovich-hall-of-fame-2021"],["I'm not a role model.","Charles Barkley","1993","Nike commercial","Power forward","https://www.nba.com/suns/grant-hill-did-it-his-way-right-way"],["Mamba out.","Kobe Bryant","2016","Los Angeles Lakers","Final game","https://www.youtube.com/watch?v=rZMqCrqqdKM"],["I want my damn respect, too.","LeBron James","2020","NBA Finals","Lakers","https://cdn-uat.nba.com/news/lebron-legacy-heat-lakers-championship"],["Job's not finished.","Kobe Bryant","2009 NBA Finals","Los Angeles Lakers","Shooting guard","https://www.nba.com/news/24-thoughts-championship-clinching-game-5-2023-finals"],["The job is done.","Nikola Jokic","2023 NBA Finals","Denver Nuggets","Serbian center","https://www.nba.com/news/24-thoughts-championship-clinching-game-5-2023-finals"],["Thank you, Coach Pop, for being more than a coach … for being more like a father to me.","Tim Duncan","Jersey retirement ceremony","San Antonio Spurs","Power forward","https://www.nba.com/news/closer-look-2020-hall-of-fame-class"],["Be quick, but don't hurry.","John Wooden","College basketball","UCLA Bruins","Ten NCAA men's championships","https://uclabruins.com/news/2013/04/17/ucla-bruins-coach-wooden-4",{"scope":"College"}],["Play hard; play smart; play together.","Dean Smith","College basketball","North Carolina Tar Heels","Two NCAA men's championships","https://goheels.com/news/2004/1/27/205471844?path=mbball",{"scope":"College"}],["Don't give up. Don't ever give up.","Jim Valvano","1993 ESPYs","NC State Wolfpack","1983 NCAA champion coach","https://www.v.org/story/jim-valvanos-iconic-espys-speech/",{"scope":"College"}],["I am and I hope I always will be someone who concentrates on 'next play'.","Mike Krzyzewski","College basketball","Duke Blue Devils","Coached five NCAA championship teams","https://goduke.com/news/2003/2/4/144693",{"scope":"College"}],["Everybody hears, but few listen.","Bobby Knight","College basketball","Indiana Hoosiers","Undefeated 1976 NCAA championship team","https://www.fiba.basketball/en/news/usa-coaching-legend-bobby-knight-passes-away-at-83",{"scope":"College"}],["Left foot, right foot, breathe.","Pat Summitt","Women's college basketball","Tennessee Lady Volunteers","Eight NCAA titles","https://www.theringer.com/2019/07/25/wnba/pat-summitt-wnba-candace-parker-glory-johnson-tennessee",{"scope":"College"}],["Since when do you have to apologize for winning a game?","Geno Auriemma","Women's college basketball","UConn Huskies","2020 response to criticism of winning margins","https://www.theuconnblog.com/2020/1/19/21072045/uconn-huskies-womens-basketball-geno-auriemma-frustrations-when-do-you-have-to-apologize-for-winning",{"scope":"College"}]],"NFL":[["I'm just here so I won't get fined.","Marshawn Lynch","2015","Seattle Seahawks","Running back","https://www.nfl.com/news/marshawn-lynch-i-m-just-here-so-i-won-t-get-fined-0ap3000000464083"],["You play to win the game!","Herm Edwards","2002","New York Jets","Head coach","https://www.nfl.com/videos/this-day-in-history-new-york-jets-coach-herm-edwards-you-play-to-win-the--275209"],["Playoffs?","Jim Mora","2001","Indianapolis Colts","Head coach","https://a.espncdn.com/page2/s/list/wildcoaches.html"],["I guarantee it.","Joe Namath","1969","New York Jets","Quarterback","https://www.profootballhof.com/character/character-discipline_19"],["I'm the best corner in the game!","Richard Sherman","2014","Seattle Seahawks","Cornerback","https://www.nfl.com/_amp/richard-sherman-i-m-the-best-corner-in-the-game-0ap2000000315484"],["They are who we thought they were!","Dennis Green","2006","Arizona Cardinals","Head coach","https://www.nfl.com/news/it-s-time-to-wonder-are-these-teams-who-we-thought-they-were-09000d5d813f1ec1"],["Just win, baby.","Al Davis","Raiders franchise slogan","AFL and NFL","Owner and former head coach","https://www.raiders.com/news/top-10-al-davis-quotes-as-ranked-by-gil-brandt-13335186"],["How 'bout them Cowboys?","Jimmy Johnson","1993","Dallas","Head coach","https://www.nfl.com/news/top-50-sounds-20-11-0ap3000000597705"],["I'm going to Disney World!","Phil Simms","1987","Super Bowl XXI","Giants quarterback","https://www.giants.com/news/phil-simms-visits-disney-world-peyton-manning-omaha-productions-super-bowl-xxi"],["Can't wait!","Bart Scott","2011","New York Jets","Linebacker","https://www.nfl.com/_amp/jets-lb-scott-s-interview-set-tone-for-afc-championship-game-09000d5d81dd20b6"],["Straight cash, homie.","Randy Moss","2005","Minnesota","Wide receiver","https://www.nfl.com/_amp/moss-returns-to-site-of-one-of-his-most-infamous-moments-09000d5d81b877ed"],["We want the ball, and we're going to score.","Matt Hasselbeck","2004","Seattle","Quarterback","https://static.clubs.nfl.com/image/upload/packers/bkyqxjwniji7xsyoyhuf.pdf#page=472"],["You like that?!","Kirk Cousins","2015","Washington","Quarterback","https://amp.nfl.com/news/redskins-qb-kirk-cousins-knows-you-like-that-0ap3000000565502"],["That's my quarterback.","Terrell Owens","2008","Dallas","Wide receiver","https://amp.nfl.com/news/another-dejecting-finish-for-t-o-cowboys-with-playoff-loss-09000d5d805f7421"],["I'm not going to be the Alabama coach.","Nick Saban","2006","Miami Dolphins","Head coach","https://www.patriots.com/news/miami-coach-saban-refuses-comment-on-tide-98356"],["I'm just about that action, boss.","Marshawn Lynch","2014 Super Bowl media day","Seattle Seahawks","Running back","https://www.nfl.com/news/marshawn-lynch-s-super-bowl-media-day-mishaps-0ap2000000319058"],["We're on to Cincinnati.","Bill Belichick","2014 press conference","New England Patriots","Head coach","https://www.nfl.com/_amp/top-50-sounds-40-31-0ap3000000556467"],["R-E-L-A-X.","Aaron Rodgers","2014 radio interview","Green Bay Packers","Quarterback","https://www.nfl.com/news/aaron-rodgers-packers-o-not-playing-fast-enough-0ap3000000399707"],["I'm retiring. For good.","Tom Brady","February 2023","Retirement announcement","Quarterback","https://www.nfl.com/news/tom-brady-retirement-23-seasons-in-nfl-buccaneers-patriots"],["I'm a man! I'm 40!","Mike Gundy","2007 press conference","Oklahoma State Cowboys","Defending a quarterback","https://www.youtube.com/watch?v=zQ3oXkDPKbM",{"scope":"College"}],["I promise you one thing: A lot of good will come out of this.","Tim Tebow","2008 postgame speech","Florida Gators","Heisman-winning quarterback","https://floridagators.com/news/2012/9/27/1070",{"scope":"College"}],["You can't spell Citrus without U-T.","Steve Spurrier","1990s college football rivalry","Florida Gators","Former Heisman-winning quarterback","https://www.cbssports.com/college-football/news/college-footballs-most-quotable-coach-steve-spurriers-best-jabs/",{"scope":"College"}],["Bring your own guts.","Dabo Swinney","2015 postgame interview","Clemson Tigers","Win over Notre Dame","https://fightingirish.com/news/2015/10/04/no-6-notre-dame-rallies-late-but-falls-24-22-to-no-12-clemson",{"scope":"College"}],["It's like rat poison.","Nick Saban","2017 postgame comments","Alabama Crimson Tide","Warning about excessive praise","https://www.saturdaydownsouth.com/news/college-football/nick-saban-media-rat-poison/",{"scope":"College"}],["The team, the team, the team.","Bo Schembechler","College football","Michigan Wolverines","Longtime head coach from 1969 to 1989","https://www.chatsports.com/michigan-wolverines/a/Bo-Schembechler-The-Team-The-Team-The-Team-581",{"scope":"College"}]],"Movies":[["I'll be back.","The Terminator","1984","Science fiction","Arnold Schwarzenegger","https://www.afi.com/afis-100-years-100-movie-quotes/"],["Here's looking at you, kid.","Casablanca","1942","Romance","Humphrey Bogart","https://www.afi.com/afis-100-years-100-movie-quotes/"],["You're gonna need a bigger boat.","Jaws","1975","Thriller","Roy Scheider","https://www.afi.com/afis-100-years-100-movie-quotes/"],["I see dead people.","The Sixth Sense","1999","Supernatural thriller","Haley Joel Osment","https://www.afi.com/afis-100-years-100-movie-quotes/"],["There's no place like home.","The Wizard of Oz","1939","Fantasy","Judy Garland","https://www.afi.com/afis-100-years-100-movie-quotes/"],["Why so serious?","The Dark Knight","2008","Superhero","Heath Ledger","https://www.acmi.net.au/stories-and-ideas/the-dark-knight-why-so-serious/"],["Nobody puts Baby in a corner.","Dirty Dancing","1987","Romance","Patrick Swayze","https://www.afi.com/afis-100-years-100-movie-quotes/"],["Show me the money!","Jerry Maguire","1996","Sports drama","Cuba Gooding Jr.","https://www.afi.com/afis-100-years-100-movie-quotes/"],["You can't handle the truth!","A Few Good Men","1992","Courtroom drama","Jack Nicholson","https://www.afi.com/afis-100-years-100-movie-quotes/"],["Life finds a way.","Jurassic Park","1993","Adventure","Jeff Goldblum","https://www.cineplex.com/news/Jurassic_Park_franchise_best_quotes"],["To infinity and beyond!","Toy Story","1995","Animation","Buzz Lightyear","https://news.disney.com/ultimate-list-toy-story-quotes"],["I feel the need—the need for speed.","Top Gun","1986","Action","Tom Cruise","https://www.afi.com/afis-100-years-100-movie-quotes/"],["As you wish.","The Princess Bride","1987","Fantasy romance","Cary Elwes","https://www.afi.com/news/afi-movie-club-the-princess-bride/"],["I'm the king of the world!","Titanic","1997","Romance","Leonardo DiCaprio","https://catalog.afi.com/Film/55202-titanic"],["Wax on, wax off.","The Karate Kid","1984","Martial arts","Pat Morita","https://www.youtube.com/watch?v=p-ES4AiOZCs"],["There's no crying in baseball!","A League of Their Own","1992","Sports comedy","Tom Hanks","https://www.afi.com/afis-100-years-100-movie-quotes/"],["Roads? Where we're going, we don't need roads.","Back to the Future","1985","Science fiction","Christopher Lloyd","https://www.imdb.com/title/tt0088763/quotes/"],["Rosebud.","Citizen Kane","1941","Drama","Orson Welles","https://www.afi.com/afis-100-years-100-movie-quotes/"],["I'm walking here!","Midnight Cowboy","1969","Drama","Dustin Hoffman","https://www.afi.com/afis-100-years-100-movie-quotes/"],["You had me at hello.","Jerry Maguire","1996","Romance","Renée Zellweger","https://www.afi.com/afis-100-years-100-movie-quotes/"],["E.T. phone home.","E.T. the Extra-Terrestrial","1982","Science fiction","Directed by Steven Spielberg","https://www.afi.com/afis-100-years-100-movie-quotes/"],["I am your father.","The Empire Strikes Back","1980","Space opera","Darth Vader","https://www.starwars.com/databank/darth-vader"],["That'll do, pig. That'll do.","Babe","1995","Family","James Cromwell","https://www.theguardian.com/film/2025/jul/21/james-cromwell-vegan-how-we-made-babe-talking-pig"],["Snap out of it!","Moonstruck","1987","Romantic comedy","Cher","https://www.afi.com/afis-100-years-100-movie-quotes/"],["Here's Johnny!","The Shining","1980","Horror","Jack Nicholson","https://www.afi.com/afis-100-years-100-movie-quotes/"],["Go ahead, make my day.","Sudden Impact","1983","Crime","Clint Eastwood","https://www.afi.com/afis-100-years-100-movie-quotes/"],["Hasta la vista, baby.","Terminator 2: Judgment Day","1991","Science fiction","Arnold Schwarzenegger","https://www.afi.com/afis-100-years-100-movie-quotes/"],["I'm as mad as hell","Network","1976","Satire","Peter Finch","https://www.afi.com/afis-100-years-100-movie-quotes/"],["Stella!","A Streetcar Named Desire","1951","Drama","Marlon Brando","https://www.afi.com/afis-100-years-100-movie-quotes/"],["Attica! Attica!","Dog Day Afternoon","1975","Crime","Al Pacino","https://www.afi.com/afis-100-years-100-movie-quotes/"],["Is it safe?","Marathon Man","1976","Thriller","Laurence Olivier","https://www.afi.com/afis-100-years-100-movie-quotes/"],["I drink your milkshake!","There Will Be Blood","2007","Drama","Daniel Day-Lewis","https://catalog.afi.com/Film/55177-THERE-WILLBEBLOOD"],["What we've got here is failure to communicate.","Cool Hand Luke","1967","Prison drama","Strother Martin","https://www.afi.com/afis-100-years-100-movie-quotes/"],["Mrs. Robinson, you're trying to seduce me.","The Graduate","1967","Comedy drama","Dustin Hoffman","https://www.afi.com/afis-100-years-100-movie-quotes/"],["I'm not bad. I'm just drawn that way.","Who Framed Roger Rabbit","1988","Fantasy comedy","Jessica Rabbit","https://www.imdb.com/title/tt0096438/characters/nm0000678"],["It's alive!","Frankenstein","1931","Horror","Colin Clive","https://www.afi.com/afis-100-years-100-movie-quotes/"],["You talking to me?","Taxi Driver","1976","Psychological drama","Travis Bickle","https://www.afi.com/afis-100-years-100-movie-quotes/"],["They're here!","Poltergeist","1982","Supernatural horror","Carol Anne Freeling","https://www.afi.com/afis-100-years-100-movie-quotes/"],["I am big! It's the pictures that got small.","Sunset Blvd.","1950","Film noir","Norma Desmond","https://www.afi.com/afis-100-years-100-movie-quotes/"],["I'm gonna make him an offer he can't refuse.","The Godfather","1972","Crime drama","Marlon Brando","https://www.afi.com/afis-100-years-100-movie-quotes/"],["Just keep swimming.","Finding Nemo","2003","Animated adventure","Dory","https://movies.disney.com/finding-nemo"],["It's a trap!","Return of the Jedi","1983","Space opera","Admiral Ackbar","https://www.starwars.com/news/15-star-wars-quotes-to-use-in-everyday-life"],["On Wednesdays we wear pink.","Mean Girls","2004","Teen comedy","The Plastics","https://www.youtube.com/watch?v=xBbOAVSBvpE"],["There is no spoon.","The Matrix","1999","Science fiction","Neo","https://f004.backblazeb2.com/file/screenplays/posts/the-matrix-1999/scripts/The%20Matrix%20-%20Release.pdf#page=72"],["I'll have what she's having.","When Harry Met Sally...","1989","Romantic comedy","Estelle Reiner","https://freshairarchive.org/segments/remembering-rob-reiner-director-who-spanned-genres"],["I volunteer as tribute!","The Hunger Games","2012","Dystopian adventure","Katniss Everdeen","https://assets.scriptslug.com/live/pdf/scripts/the-hunger-games-2012.pdf?v=1729115022#page=19"],["Houston, we have a problem.","Apollo 13","1995","Historical space drama","Tom Hanks","https://www.universalpicturesathome.com/movies/apollo-13"],["A professor flees a temple as a giant rolling stone barrels down the passage.","Raiders of the Lost Ark","1981","Adventure","Harrison Ford","https://www.rottentomatoes.com/m/raiders_of_the_lost_ark",{"kind":"context","sourceType":"film-reference"}],["A knight waits while rivals decide which ordinary-looking cup might save a dying man.","Indiana Jones and the Last Crusade","1989","Adventure","Sean Connery","https://www.rottentomatoes.com/m/indiana_jones_and_the_last_crusade",{"kind":"context","sourceType":"film-reference"}],["A farm boy gazes toward two suns setting on the desert horizon.","Star Wars: A New Hope","1977","Space adventure","Mark Hamill","https://www.rottentomatoes.com/m/star_wars_episode_iv_a_new_hope",{"kind":"context","sourceType":"film-reference"}],["A scavenger slides down a sand dune after retrieving parts from a wrecked warship.","Star Wars: The Force Awakens","2015","Space adventure","Daisy Ridley","https://www.rottentomatoes.com/m/star_wars_episode_vii_the_force_awakens",{"kind":"context","sourceType":"film-reference"}],["A young mechanic races a homemade vehicle through a lethal desert course.","Star Wars: The Phantom Menace","1999","Space adventure","Jake Lloyd","https://static.rottentomatoes.com/m/star_wars_episode_i_the_phantom_menace",{"kind":"context","sourceType":"film-reference"}],["Former friends confront each other beside rivers of molten lava.","Star Wars: Revenge of the Sith","2005","Space adventure","Ewan McGregor","https://www.rottentomatoes.com/m/star_wars_episode_iii_revenge_of_the_sith",{"kind":"context","sourceType":"film-reference"}],["A rebel team sends secret plans from a tropical communications facility.","Rogue One: A Star Wars Story","2016","Space adventure","Felicity Jones","https://www.rottentomatoes.com/m/rogue_one_a_star_wars_story",{"kind":"context","sourceType":"film-reference"}],["A wizard stands on a narrow bridge confronting a fiery creature while his companions escape.","The Lord of the Rings: The Fellowship of the Ring","2001","Fantasy","Elijah Wood","https://www.rottentomatoes.com/m/the_lord_of_the_rings_the_fellowship_of_the_ring",{"kind":"context","sourceType":"film-reference"}],["Defenders watch a vast army approach a fortress during a rainstorm.","The Lord of the Rings: The Two Towers","2002","Fantasy","Viggo Mortensen","https://www.rottentomatoes.com/m/the_lord_of_the_rings_the_two_towers",{"kind":"context","sourceType":"film-reference"}],["A loyal companion carries his exhausted friend up the slopes of a volcano.","The Lord of the Rings: The Return of the King","2003","Fantasy","Sean Astin","https://www.rottentomatoes.com/m/the_lord_of_the_rings_the_return_of_the_king",{"kind":"context","sourceType":"film-reference"}],["An unsuspecting host watches a group of dwarves eat their way through his pantry.","The Hobbit: An Unexpected Journey","2012","Fantasy","Martin Freeman","https://www.rottentomatoes.com/m/the_hobbit_an_unexpected_journey",{"kind":"context","sourceType":"film-reference"}],["Students wait as a talking hat determines which school house they will belong to.","Harry Potter and the Sorcerer's Stone","2001","Fantasy","Daniel Radcliffe","https://www.rottentomatoes.com/m/harry_potter_and_the_sorcerers_stone",{"kind":"context","sourceType":"film-reference"}],["A flying blue car collides with a tree that can fight back.","Harry Potter and the Chamber of Secrets","2002","Fantasy","Rupert Grint","https://www.rottentomatoes.com/m/harry_potter_and_the_chamber_of_secrets",{"kind":"context","sourceType":"film-reference"}],["A student meets a winged creature and takes a thrilling ride around the grounds.","Harry Potter and the Prisoner of Azkaban","2004","Fantasy","Emma Watson","https://www.rottentomatoes.com/m/harry_potter_and_the_prisoner_of_azkaban",{"kind":"context","sourceType":"film-reference"}],["A teenage champion dodges a dragon while attempting to retrieve a golden egg.","Harry Potter and the Goblet of Fire","2005","Fantasy","Daniel Radcliffe","https://www.rottentomatoes.com/m/harry_potter_and_the_goblet_of_fire",{"kind":"context","sourceType":"film-reference"}],["A determined housewife steps forward to defend her daughter during the school’s final battle.","Harry Potter and the Deathly Hallows: Part 2","2011","Fantasy","Ralph Fiennes","https://www.rottentomatoes.com/m/harry_potter_and_the_deathly_hallows_part_2",{"kind":"context","sourceType":"film-reference"}],["A child discovers a snowy forest beyond the coats in an ordinary piece of furniture.","The Chronicles of Narnia: The Lion, the Witch and the Wardrobe","2005","Fantasy","Georgie Henley","https://www.rottentomatoes.com/m/chronicles_of_narnia_lion_witch_wardrobe",{"kind":"context","sourceType":"film-reference"}],["A boy reading in an attic gradually realizes the story is aware of him.","The NeverEnding Story","1984","Fantasy","Barret Oliver","https://www.rottentomatoes.com/m/the_neverending_story_1984",{"kind":"context","sourceType":"film-reference"}],["A teenager must navigate a room whose staircases appear to defy gravity.","Labyrinth","1986","Fantasy","Jennifer Connelly","https://www.rottentomatoes.com/m/labyrinth",{"kind":"context","sourceType":"film-reference"}],["A grown man learns to imagine the food at an apparently empty feast.","Hook","1991","Fantasy","Robin Williams","https://www.rottentomatoes.com/m/hook",{"kind":"context","sourceType":"film-reference"}],["An ancient book is read aloud, awakening a long-buried enemy.","The Mummy","1999","Adventure","Brendan Fraser","https://www.rottentomatoes.com/m/the_mummy",{"kind":"context","sourceType":"film-reference"}],["A pirate calmly steps onto a dock just as his sinking boat disappears beneath him.","Pirates of the Caribbean: The Curse of the Black Pearl","2003","Adventure","Johnny Depp","https://www.rottentomatoes.com/m/pirates_of_the_caribbean_the_curse_of_the_black_pearl",{"kind":"context","sourceType":"film-reference"}],["A huge revolving water wheel carries sword-fighting rivals through a tropical island.","Pirates of the Caribbean: Dead Man's Chest","2006","Adventure","Orlando Bloom","https://www.rottentomatoes.com/m/pirates_of_the_caribbean_dead_mans_chest",{"kind":"context","sourceType":"film-reference"}],["A warrior reveals his identity to an emperor after surviving an arena contest.","Gladiator","2000","Historical epic","Russell Crowe","https://www.rottentomatoes.com/m/gladiator",{"kind":"context","sourceType":"film-reference"}],["A warrior on horseback encourages Scottish soldiers who are considering leaving the battlefield.","Braveheart","1995","Historical epic","Mel Gibson","https://www.rottentomatoes.com/m/1065684-braveheart",{"kind":"context","sourceType":"film-reference"}],["An American captive learns swordsmanship and customs in a mountain village.","The Last Samurai","2003","Historical epic","Tom Cruise","https://www.rottentomatoes.com/m/last_samurai",{"kind":"context","sourceType":"film-reference"}],["A defender bargains for the lives of a city’s civilian population rather than its treasure.","Kingdom of Heaven","2005","Historical epic","Orlando Bloom","https://www.rottentomatoes.com/m/kingdom_of_heaven",{"kind":"context","sourceType":"film-reference"}],["Two bitter rivals drive chariots around a massive arena filled with spectators.","Ben-Hur","1959","Historical epic","Charlton Heston","https://www.rottentomatoes.com/m/benhur",{"kind":"context","sourceType":"film-reference"}],["A lone rider emerges slowly from the shimmering desert heat.","Lawrence of Arabia","1962","Historical epic","Peter O'Toole","https://www.rottentomatoes.com/m/lawrence_of_arabia",{"kind":"context","sourceType":"film-reference"}],["Captured rebels stand to identify themselves, refusing to single out their leader.","Spartacus","1960","Historical epic","Kirk Douglas","https://www.rottentomatoes.com/m/1019544-spartacus",{"kind":"context","sourceType":"film-reference"}],["A crowd of refugees faces the sea before a path appears through the water.","The Ten Commandments","1956","Biblical epic","Yul Brynner","https://www.rottentomatoes.com/m/1021015-ten_commandments",{"kind":"context","sourceType":"film-reference"}],["A young woman twirls and sings alone amid green Alpine hills.","The Sound of Music","1965","Musical","Julie Andrews","https://www.rottentomatoes.com/m/sound_of_music",{"kind":"context","sourceType":"film-reference"}],["A nanny and her companions step through a sidewalk drawing into an animated world.","Mary Poppins","1964","Musical fantasy","Julie Andrews","https://www.rottentomatoes.com/m/mary_poppins",{"kind":"context","sourceType":"film-reference"}],["A young couple meets at a gym dance despite the rivalry surrounding them.","West Side Story","1961","Musical","Natalie Wood","https://www.rottentomatoes.com/m/west_side_story",{"kind":"context","sourceType":"film-reference"}],["A high-school couple reunites at a carnival after a dramatic change of wardrobe.","Grease","1978","Musical","John Travolta","https://www.rottentomatoes.com/m/grease",{"kind":"context","sourceType":"film-reference"}],["A teenager defiantly joins a televised dance show in Baltimore.","Hairspray","2007","Musical","Nikki Blonsky","https://www.rottentomatoes.com/m/hairspray",{"kind":"context","sourceType":"film-reference"}],["Female inmates transform their accounts of crimes into a stylized prison musical number.","Chicago","2002","Musical","Renée Zellweger","https://www.rottentomatoes.com/m/chicago",{"kind":"context","sourceType":"film-reference"}],["A penniless writer and a cabaret star sing their feelings on a rooftop.","Moulin Rouge!","2001","Musical romance","Nicole Kidman","https://www.rottentomatoes.com/m/moulin_rouge_2001",{"kind":"context","sourceType":"film-reference"}],["Two frustrated artists dance beside a road overlooking Los Angeles at twilight.","La La Land","2016","Musical romance","Emma Stone","https://www.rottentomatoes.com/m/la_la_land",{"kind":"context","sourceType":"film-reference"}],["A troupe steps into the spotlight despite being mocked by society.","The Greatest Showman","2017","Musical","Hugh Jackman","https://www.rottentomatoes.com/m/the_greatest_showman_2017",{"kind":"context","sourceType":"film-reference"}],["A misunderstood student rises above an emerald city on a broom.","Wicked","2024","Musical fantasy","Cynthia Erivo","https://www.rottentomatoes.com/m/wicked_2024",{"kind":"context","sourceType":"film-reference"}],["A desperate mother sings about the dreams she has lost.","Les Misérables","2012","Musical drama","Anne Hathaway","https://www.rottentomatoes.com/m/les_miserables_2012",{"kind":"context","sourceType":"film-reference"}],["A joyful man dances with an umbrella and splashes through puddles.","Singin' in the Rain","1952","Musical","Gene Kelly","https://www.rottentomatoes.com/m/singin_in_the_rain",{"kind":"context","sourceType":"film-reference"}],["A newly engaged pair arrives at an eccentric mansion during a storm.","The Rocky Horror Picture Show","1975","Musical horror comedy","Tim Curry","https://www.rottentomatoes.com/m/rocky_horror_picture_show",{"kind":"context","sourceType":"film-reference"}],["Two musicians wearing dark suits and sunglasses cause chaos inside a shopping mall.","The Blues Brothers","1980","Musical comedy","John Belushi","https://www.rottentomatoes.com/m/blues_brothers",{"kind":"context","sourceType":"film-reference"}],["An underdog boxer finishes a run by raising his arms above Philadelphia.","Rocky","1976","Sports drama","Sylvester Stallone","https://www.rottentomatoes.com/m/1017776-rocky",{"kind":"context","sourceType":"film-reference"}],["A rematch leaves two heavyweights struggling to stand before the referee finishes counting.","Rocky II","1979","Sports drama","Talia Shire","https://www.rottentomatoes.com/m/rocky_ii",{"kind":"context","sourceType":"film-reference"}],["An American boxer trains through snow while his opponent uses advanced equipment.","Rocky IV","1985","Sports drama","Dolph Lundgren","https://www.rottentomatoes.com/m/rocky_iv",{"kind":"context","sourceType":"film-reference"}],["A retired champion coaches a young fighter whose father's reputation precedes him.","Creed","2015","Sports drama","Michael B. Jordan","https://www.rottentomatoes.com/m/creed_2015",{"kind":"context","sourceType":"film-reference"}],["A fighter retreats to a remote desert training camp to prepare for a rematch.","Creed II","2018","Sports drama","Michael B. Jordan","https://www.rottentomatoes.com/m/creed_ii",{"kind":"context","sourceType":"film-reference"}],["An aging prizefighter rehearses in front of a dressing-room mirror.","Raging Bull","1980","Sports drama","Robert De Niro","https://www.rottentomatoes.com/m/raging_bull",{"kind":"context","sourceType":"film-reference"}],["A small-town coach uses a tape measure to reassure his players about a huge arena.","Hoosiers","1986","Sports drama","Gene Hackman","https://www.rottentomatoes.com/m/hoosiers",{"kind":"context","sourceType":"film-reference"}],["A coach brings young athletes to a historic battlefield to teach them about unity.","Remember the Titans","2000","Sports drama","Denzel Washington","https://www.rottentomatoes.com/m/remember_the_titans",{"kind":"context","sourceType":"film-reference"}],["A Texas team receives an emotional halftime talk during its championship game.","Friday Night Lights","2004","Sports drama","Billy Bob Thornton","https://www.rottentomatoes.com/m/friday_night_lights",{"kind":"context","sourceType":"film-reference"}],["A mother explains blocking by comparing teammates to family members.","The Blind Side","2009","Sports drama","Sandra Bullock","https://www.rottentomatoes.com/m/1212694-blind_side",{"kind":"context","sourceType":"film-reference"}],["Players carry a determined walk-on off the field after his brief moment in the game.","Rudy","1993","Sports drama","Sean Astin","https://www.rottentomatoes.com/m/rudy",{"kind":"context","sourceType":"film-reference"}],["A farmer plays catch at twilight with the younger version of his late father.","Field of Dreams","1989","Sports fantasy","Kevin Costner","https://www.universalpicturesathome.com/movies/field-of-dreams",{"kind":"context","sourceType":"film-reference"}],["A baseball hit shatters stadium lights while sparks rain across the field.","The Natural","1984","Sports drama","Robert Redford","https://www.rottentomatoes.com/m/natural",{"kind":"context","sourceType":"film-reference"}],["A veteran catcher offers a young pitcher advice about handling minor-league baseball.","Bull Durham","1988","Sports comedy","Kevin Costner","https://www.rottentomatoes.com/m/bull_durham",{"kind":"context","sourceType":"film-reference"}],["A baseball executive watches footage of a player who fails to notice his own home run.","Moneyball","2011","Sports drama","Brad Pitt","https://www.rottentomatoes.com/m/moneyball",{"kind":"context","sourceType":"film-reference"}],["A groundbreaking player retreats to a tunnel after facing insults from an opposing manager.","42","2013","Sports biography","Chadwick Boseman","https://www.rottentomatoes.com/m/42_2013",{"kind":"context","sourceType":"film-reference"}],["Children devise elaborate plans to retrieve a valuable ball from a neighbor’s yard.","The Sandlot","1993","Family sports","Tom Guiry","https://www.rottentomatoes.com/m/sandlot",{"kind":"context","sourceType":"film-reference"}],["A pitcher with poor eyesight makes a dramatic entrance accompanied by the crowd’s favorite music.","Major League","1989","Sports comedy","Charlie Sheen","https://www.rottentomatoes.com/m/major_league",{"kind":"context","sourceType":"film-reference"}],["An aging player reunites with women from a wartime baseball league.","A League of Their Own","1992","Sports comedy","Geena Davis","https://www.rottentomatoes.com/m/a_league_of_their_own",{"kind":"context","sourceType":"film-reference"}],["A youth hockey team practices an unusual formation inspired by birds.","The Mighty Ducks","1992","Family sports","Emilio Estevez","https://www.rottentomatoes.com/m/mighty_ducks",{"kind":"context","sourceType":"film-reference"}],["After a sled crash, teammates carry their equipment toward the finish line.","Cool Runnings","1993","Sports comedy","John Candy","https://www.rottentomatoes.com/m/1046227-cool_runnings",{"kind":"context","sourceType":"film-reference"}],["A basketball star stretches impossibly far to reach the hoop just before time expires.","Space Jam","1996","Sports fantasy","Michael Jordan","https://www.rottentomatoes.com/m/space_jam",{"kind":"context","sourceType":"film-reference"}],["A school gym is locked until players make progress in the classroom.","Coach Carter","2005","Sports drama","Samuel L. Jackson","https://www.rottentomatoes.com/m/coach_carter",{"kind":"context","sourceType":"film-reference"}],["A talented young prospect faces his estranged father in a one-on-one game.","He Got Game","1998","Sports drama","Ray Allen","https://www.rottentomatoes.com/m/he_got_game",{"kind":"context","sourceType":"film-reference"}],["Two streetball players use misleading appearances to hustle opponents on outdoor courts.","White Men Can't Jump","1992","Sports comedy","Wesley Snipes","https://www.rottentomatoes.com/m/white_men_cant_jump",{"kind":"context","sourceType":"film-reference"}],["A late-night one-on-one contest becomes a test of a couple's feelings.","Love & Basketball","2000","Sports romance","Sanaa Lathan","https://www.rottentomatoes.com/m/love_and_basketball",{"kind":"context","sourceType":"film-reference"}],["A scout discovers an overlooked player dominating an outdoor game in Spain.","Hustle","2022","Sports drama","Adam Sandler","https://www.rottentomatoes.com/m/hustle_2022",{"kind":"context","sourceType":"film-reference"}],["A sneaker executive pitches an unprecedented endorsement deal to a rookie's family.","Air","2023","Sports business drama","Matt Damon","https://www.rottentomatoes.com/m/air_2023",{"kind":"context","sourceType":"film-reference"}],["A father teaches two young sisters to play tennis on public courts in Compton.","King Richard","2021","Sports biography","Will Smith","https://www.rottentomatoes.com/m/king_richard",{"kind":"context","sourceType":"film-reference"}],["A coach puts his team through repeated skating drills until they find a shared identity.","Miracle","2004","Sports drama","Kurt Russell","https://www.rottentomatoes.com/m/miracle",{"kind":"context","sourceType":"film-reference"}],["A young martial artist uses a technique inspired by a small handheld drum.","The Karate Kid Part II","1986","Martial arts","Ralph Macchio","https://www.rottentomatoes.com/m/karate_kid_part_2",{"kind":"context","sourceType":"film-reference"}],["A martial artist must overcome an opponent in a room filled with mirrors.","Enter the Dragon","1973","Martial arts","Bruce Lee","https://www.rottentomatoes.com/m/enter_the_dragon",{"kind":"context","sourceType":"film-reference"}],["A hero battles dozens of identical-looking adversaries in a courtyard.","The Matrix Reloaded","2003","Science fiction","Keanu Reeves","https://www.rottentomatoes.com/m/matrix_reloaded",{"kind":"context","sourceType":"film-reference"}],["A hotel hallway rotates while a suited man fights against shifting gravity.","Inception","2010","Science fiction","Leonardo DiCaprio","https://www.rottentomatoes.com/m/inception",{"kind":"context","sourceType":"film-reference"}],["An astronaut watches decades of family messages after returning from a time-distorted planet.","Interstellar","2014","Science fiction","Matthew McConaughey","https://www.rottentomatoes.com/m/interstellar_2014",{"kind":"context","sourceType":"film-reference"}],["A stranded astronaut attempts to grow food inside a habitat on a barren planet.","The Martian","2015","Science fiction","Matt Damon","https://www.rottentomatoes.com/m/the_martian",{"kind":"context","sourceType":"film-reference"}],["An astronaut tumbles helplessly through space after debris strikes an orbital mission.","Gravity","2013","Science fiction","Sandra Bullock","https://www.rottentomatoes.com/m/gravity_2013",{"kind":"context","sourceType":"film-reference"}],["A linguist approaches a glass barrier to communicate with beings using circular symbols.","Arrival","2016","Science fiction","Amy Adams","https://www.rottentomatoes.com/m/arrival_2016",{"kind":"context","sourceType":"film-reference"}],["A scientist enters a mysterious machine and experiences an otherworldly beach.","Contact","1997","Science fiction","Jodie Foster","https://www.rottentomatoes.com/m/1078021-contact",{"kind":"context","sourceType":"film-reference"}],["Scientists play a short sequence of musical notes to communicate with a spacecraft.","Close Encounters of the Third Kind","1977","Science fiction","Richard Dreyfuss","https://www.rottentomatoes.com/m/close_encounters_of_the_third_kind",{"kind":"context","sourceType":"film-reference"}],["An astronaut tries to disconnect a computer that has turned against the crew.","2001: A Space Odyssey","1968","Science fiction","Keir Dullea","https://www.rottentomatoes.com/m/2001_a_space_odyssey",{"kind":"context","sourceType":"film-reference"}],["An artificial human rescues a pursuer from a rooftop and reflects on disappearing memories.","Blade Runner","1982","Science fiction","Harrison Ford","https://www.rottentomatoes.com/m/blade_runner_1982",{"kind":"context","sourceType":"film-reference"}],["An investigator discovers a carved wooden horse in a ruined orphanage.","Blade Runner 2049","2017","Science fiction","Ryan Gosling","https://www.rottentomatoes.com/m/blade_runner_2049",{"kind":"context","sourceType":"film-reference"}],["A crew member’s dinner suddenly becomes a terrifying medical emergency.","Alien","1979","Science fiction horror","Sigourney Weaver","https://www.rottentomatoes.com/m/alien",{"kind":"context","sourceType":"film-reference"}],["A survivor uses an industrial loading suit to protect a child from a monstrous queen.","Aliens","1986","Science fiction action","Sigourney Weaver","https://www.rottentomatoes.com/m/1000617-aliens",{"kind":"context","sourceType":"film-reference"}],["A soldier covers himself in mud to avoid being tracked by a heat-sensing hunter.","Predator","1987","Science fiction action","Arnold Schwarzenegger","https://www.rottentomatoes.com/m/predator",{"kind":"context","sourceType":"film-reference"}],["Men restrained to chairs undergo a blood test to determine who is still human.","The Thing","1982","Science fiction horror","Kurt Russell","https://www.rottentomatoes.com/m/1021244-thing",{"kind":"context","sourceType":"film-reference"}],["A cybernetic officer enters a corporate boardroom to confront the people behind his creation.","Robocop","1987","Science fiction action","Peter Weller","https://www.rottentomatoes.com/m/1017712-robocop",{"kind":"context","sourceType":"film-reference"}],["A confused traveler reaches a Martian customs checkpoint in an elaborate disguise.","Total Recall","1990","Science fiction action","Arnold Schwarzenegger","https://www.rottentomatoes.com/m/total_recall",{"kind":"context","sourceType":"film-reference"}],["A detective moves floating images with his hands to investigate a future crime.","Minority Report","2002","Science fiction thriller","Tom Cruise","https://www.rottentomatoes.com/m/minority_report",{"kind":"context","sourceType":"film-reference"}],["A detective questions a robot that appears able to dream and make its own decisions.","I, Robot","2004","Science fiction","Will Smith","https://www.rottentomatoes.com/m/i_robot",{"kind":"context","sourceType":"film-reference"}],["A programmer conducts repeated interviews with a remarkably human-looking machine.","Ex Machina","2014","Science fiction","Alicia Vikander","https://www.rottentomatoes.com/m/ex_machina",{"kind":"context","sourceType":"film-reference"}],["A bureaucrat discovers his own body changing during an alien eviction operation.","District 9","2009","Science fiction","Sharlto Copley","https://www.rottentomatoes.com/m/district_9",{"kind":"context","sourceType":"film-reference"}],["A soldier keeps waking at the same military base after dying in battle.","Edge of Tomorrow","2014","Science fiction action","Emily Blunt","https://www.rottentomatoes.com/m/live_die_repeat_edge_of_tomorrow",{"kind":"context","sourceType":"film-reference"}],["A hired killer faces a future version of himself at his usual execution site.","Looper","2012","Science fiction thriller","Joseph Gordon-Levitt","https://www.rottentomatoes.com/m/looper",{"kind":"context","sourceType":"film-reference"}],["A soldier repeatedly experiences the final minutes of a commuter train journey.","Source Code","2011","Science fiction thriller","Jake Gyllenhaal","https://www.rottentomatoes.com/m/source_code",{"kind":"context","sourceType":"film-reference"}],["An opera singer performs for an audience while a fight erupts elsewhere on a luxury spacecraft.","The Fifth Element","1997","Science fiction action","Milla Jovovich","https://www.rottentomatoes.com/m/fifth_element",{"kind":"context","sourceType":"film-reference"}],["A recruit struggles with an awkward writing test in a room of competing candidates.","Men in Black","1997","Science fiction comedy","Will Smith","https://www.rottentomatoes.com/m/men_in_black",{"kind":"context","sourceType":"film-reference"}],["A president addresses assembled pilots before a final coordinated defense of Earth.","Independence Day","1996","Science fiction action","Will Smith","https://www.rottentomatoes.com/m/1071806-independence_day",{"kind":"context","sourceType":"film-reference"}],["Oil drillers train as astronauts to confront an asteroid approaching Earth.","Armageddon","1998","Science fiction disaster","Bruce Willis","https://www.rottentomatoes.com/m/armageddon",{"kind":"context","sourceType":"film-reference"}],["A teenager rides with a loved one toward higher ground as a giant wave approaches.","Deep Impact","1998","Science fiction disaster","Elijah Wood","https://www.rottentomatoes.com/m/deep_impact",{"kind":"context","sourceType":"film-reference"}],["A father watches a strange machine rise from beneath the street.","War of the Worlds","2005","Science fiction thriller","Tom Cruise","https://www.rottentomatoes.com/m/war_of_the_worlds",{"kind":"context","sourceType":"film-reference"}],["A young heir must keep his hand inside a box despite experiencing intense pain.","Dune","2021","Science fiction epic","Timothée Chalamet","https://www.rottentomatoes.com/m/dune_2021",{"kind":"context","sourceType":"film-reference"}],["A newcomer attempts to mount an enormous sandworm in the desert.","Dune: Part Two","2024","Science fiction epic","Zendaya","https://www.rottentomatoes.com/m/dune_part_two",{"kind":"context","sourceType":"film-reference"}],["An astronaut makes a devastating discovery beside the remains of a recognizable monument.","Planet of the Apes","1968","Science fiction","Charlton Heston","https://www.rottentomatoes.com/m/1016397-planet_of_the_apes",{"kind":"context","sourceType":"film-reference"}],["An intelligent ape openly defies his captors for the first time.","Rise of the Planet of the Apes","2011","Science fiction","Andy Serkis","https://www.rottentomatoes.com/m/rise_of_the_planet_of_the_apes",{"kind":"context","sourceType":"film-reference"}],["Two communities negotiate a fragile truce while trying to restore a hydroelectric dam.","Dawn of the Planet of the Apes","2014","Science fiction","Andy Serkis","https://www.rottentomatoes.com/m/dawn_of_the_planet_of_the_apes",{"kind":"context","sourceType":"film-reference"}],["A convoy veers off its expected route, beginning a desperate chase across a wasteland.","Mad Max: Fury Road","2015","Action","Charlize Theron","https://www.rottentomatoes.com/m/mad_max_fury_road",{"kind":"context","sourceType":"film-reference"}],["A lone driver helps a besieged desert community defend its fuel supply.","The Road Warrior","1981","Action","Mel Gibson","https://www.rottentomatoes.com/m/mad_max_2_the_road_warrior",{"kind":"context","sourceType":"film-reference"}],["An undercover officer joins a nighttime street race to gain the trust of a crew.","The Fast and the Furious","2001","Action","Paul Walker","https://www.rottentomatoes.com/m/1108372-fast_and_the_furious",{"kind":"context","sourceType":"film-reference"}],["A pair of cars pulls a massive safe through the streets of Rio.","Fast Five","2011","Action","Vin Diesel","https://www.rottentomatoes.com/m/fast_five",{"kind":"context","sourceType":"film-reference"}],["A spy hangs from a cable only inches above the floor of a secure computer room.","Mission: Impossible","1996","Spy thriller","Tom Cruise","https://www.rottentomatoes.com/m/mission_impossible",{"kind":"context","sourceType":"film-reference"}],["A spy climbs the exterior glass of a skyscraper using a pair of special gloves.","Mission: Impossible - Ghost Protocol","2011","Spy thriller","Tom Cruise","https://www.rottentomatoes.com/m/mission_impossible_ghost_protocol",{"kind":"context","sourceType":"film-reference"}],["A helicopter pursuit unfolds through rugged mountain terrain.","Mission: Impossible - Fallout","2018","Spy thriller","Rebecca Ferguson","https://www.rottentomatoes.com/m/mission_impossible_fallout",{"kind":"context","sourceType":"film-reference"}],["A newly promoted agent faces an adversary at a high-stakes poker table.","Casino Royale","2006","Spy thriller","Daniel Craig","https://www.rottentomatoes.com/m/casino_royale",{"kind":"context","sourceType":"film-reference"}],["An agent returns to a remote Scottish childhood home to prepare for a confrontation.","Skyfall","2012","Spy thriller","Javier Bardem","https://www.rottentomatoes.com/m/skyfall",{"kind":"context","sourceType":"film-reference"}],["A captive agent struggles beneath an approaching industrial laser.","Goldfinger","1964","Spy thriller","Sean Connery","https://www.rottentomatoes.com/m/goldfinger",{"kind":"context","sourceType":"film-reference"}],["An agent drives a tank through city streets during a pursuit.","GoldenEye","1995","Spy thriller","Pierce Brosnan","https://www.rottentomatoes.com/m/goldeneye",{"kind":"context","sourceType":"film-reference"}],["An amnesiac discovers several passports and cash in a Swiss safe-deposit box.","The Bourne Identity","2002","Spy thriller","Matt Damon","https://www.rottentomatoes.com/m/bourne_identity",{"kind":"context","sourceType":"film-reference"}],["A fugitive tries to guide a journalist through a crowded London railway station.","The Bourne Ultimatum","2007","Spy thriller","Matt Damon","https://static.rottentomatoes.com/m/bourne_ultimatum",{"kind":"context","sourceType":"film-reference"}],["A hotel concierge recognizes a retired assassin who has just returned to the underworld.","John Wick","2014","Action","Keanu Reeves","https://www.rottentomatoes.com/m/john_wick",{"kind":"context","sourceType":"film-reference"}],["A weary combatant struggles to reach the top of a lengthy Parisian staircase before sunrise.","John Wick: Chapter 4","2023","Action","Keanu Reeves","https://www.rottentomatoes.com/m/john_wick_chapter_4",{"kind":"context","sourceType":"film-reference"}],["An off-duty police officer is stranded barefoot in a skyscraper during a holiday party.","Die Hard","1988","Action thriller","Bruce Willis","https://www.rottentomatoes.com/m/die_hard",{"kind":"context","sourceType":"film-reference"}],["A civilian takes the wheel of a bus that must maintain its speed to survive.","Speed","1994","Action thriller","Sandra Bullock","https://www.rottentomatoes.com/m/speed_1994",{"kind":"context","sourceType":"film-reference"}],["An undercover agent pursues an elusive surfer and later faces a difficult choice.","Point Break","1991","Action thriller","Keanu Reeves","https://www.rottentomatoes.com/m/point_break",{"kind":"context","sourceType":"film-reference"}],["A Detroit detective improvises a convincing story to obtain a hotel room in California.","Beverly Hills Cop","1984","Action comedy","Eddie Murphy","https://www.rottentomatoes.com/m/beverly_hills_cop",{"kind":"context","sourceType":"film-reference"}],["A detective from Hong Kong and an LAPD officer struggle to communicate during their first case.","Rush Hour","1998","Action comedy","Jackie Chan","https://www.rottentomatoes.com/m/rush_hour",{"kind":"context","sourceType":"film-reference"}],["A treasure hunter examines a founding document for a hidden message.","National Treasure","2004","Adventure","Nicolas Cage","https://www.rottentomatoes.com/m/national_treasure",{"kind":"context","sourceType":"film-reference"}],["A group of children uncovers a pirate ship hidden far below their town.","The Goonies","1985","Adventure","Sean Astin","https://www.rottentomatoes.com/m/goonies",{"kind":"context","sourceType":"film-reference"}],["Four boys encounter a dangerously timed train while crossing a railway bridge.","Stand by Me","1986","Coming-of-age drama","River Phoenix","https://www.rottentomatoes.com/m/stand_by_me_1986",{"kind":"context","sourceType":"film-reference"}],["Two teenagers hide inside an abandoned church after a confrontation.","The Outsiders","1983","Coming-of-age drama","C. Thomas Howell","https://www.rottentomatoes.com/m/outsiders",{"kind":"context","sourceType":"film-reference"}],["A group of students performs an impromptu dance in a school library during Saturday detention.","The Breakfast Club","1985","Teen drama","Molly Ringwald","https://www.universalpicturesathome.com/movies/the-breakfast-club",{"kind":"context","sourceType":"film-reference"}],["A student unexpectedly takes over a downtown parade float.","Ferris Bueller's Day Off","1986","Teen comedy","Matthew Broderick","https://www.rottentomatoes.com/m/ferris_buellers_day_off",{"kind":"context","sourceType":"film-reference"}],["A girl finally shares a birthday cake with the boy she likes.","Sixteen Candles","1984","Teen comedy","Molly Ringwald","https://www.rottentomatoes.com/m/sixteen_candles",{"kind":"context","sourceType":"film-reference"}],["A fashion-conscious teen selects an outfit with the aid of a computer program.","Clueless","1995","Teen comedy","Alicia Silverstone","https://www.rottentomatoes.com/m/clueless",{"kind":"context","sourceType":"film-reference"}],["A rebellious student serenades someone from the bleachers with help from the marching band.","10 Things I Hate About You","1999","Teen romance","Heath Ledger","https://www.rottentomatoes.com/m/10_things_i_hate_about_you",{"kind":"context","sourceType":"film-reference"}],["A student records her perspective on the rumors circulating about her school life.","Easy A","2010","Teen comedy","Emma Stone","https://www.rottentomatoes.com/m/easy-a",{"kind":"context","sourceType":"film-reference"}],["An underestimated law student notices a crucial fact about a witness's hair treatment.","Legally Blonde","2001","Comedy","Reese Witherspoon","https://www.rottentomatoes.com/m/legally_blonde",{"kind":"context","sourceType":"film-reference"}],["An undercover agent walks into a room after a remarkably elaborate makeover.","Miss Congeniality","2000","Comedy","Sandra Bullock","https://www.rottentomatoes.com/m/miss_congeniality",{"kind":"context","sourceType":"film-reference"}],["A fashion editor explains why a supposedly ordinary blue sweater still reflects industry decisions.","The Devil Wears Prada","2006","Comedy drama","Meryl Streep","https://www.rottentomatoes.com/m/the_devil_wears_prada",{"kind":"context","sourceType":"film-reference"}],["A retired professional arrives in a suit at a youthful digital fashion company.","The Intern","2015","Comedy drama","Robert De Niro","https://www.rottentomatoes.com/m/the_intern",{"kind":"context","sourceType":"film-reference"}],["A shy teenager is transformed for her introduction to royal life.","The Princess Diaries","2001","Comedy","Anne Hathaway","https://www.rottentomatoes.com/m/princess_diaries",{"kind":"context","sourceType":"film-reference"}],["A bewildered adult revives a dull party by starting a coordinated dance to an old hit.","13 Going on 30","2004","Romantic comedy","Jennifer Garner","https://www.rottentomatoes.com/m/13_going_on_30",{"kind":"context","sourceType":"film-reference"}],["A famous visitor steps into the quiet bookshop of someone she has come to care about.","Notting Hill","1999","Romantic comedy","Julia Roberts","https://static.rottentomatoes.com/m/notting_hill",{"kind":"context","sourceType":"film-reference"}],["A transformed shopper returns to a boutique whose staff had previously refused to help her.","Pretty Woman","1990","Romantic comedy","Julia Roberts","https://www.rottentomatoes.com/m/pretty_woman",{"kind":"context","sourceType":"film-reference"}],["Two strangers finally encounter one another high above Manhattan.","Sleepless in Seattle","1993","Romantic comedy","Tom Hanks","https://www.rottentomatoes.com/m/sleepless_in_seattle",{"kind":"context","sourceType":"film-reference"}],["A woman meets the anonymous correspondent she loves in a New York park.","You've Got Mail","1998","Romantic comedy","Meg Ryan","https://www.rottentomatoes.com/m/youve_got_mail",{"kind":"context","sourceType":"film-reference"}],["An unexpected wedding arrangement brings a demanding editor to her assistant’s Alaskan hometown.","The Proposal","2009","Romantic comedy","Sandra Bullock","https://www.rottentomatoes.com/m/10010458-proposal",{"kind":"context","sourceType":"film-reference"}],["Two women use a mahjong match to communicate a difficult decision about love and family.","Crazy Rich Asians","2018","Romantic comedy","Constance Wu","https://www.rottentomatoes.com/m/crazy_rich_asians",{"kind":"context","sourceType":"film-reference"}],["A backyard gathering descends into confusion as several romantic relationships collide.","Crazy, Stupid, Love.","2011","Romantic comedy","Steve Carell","https://www.rottentomatoes.com/m/crazy_stupid_love_2011",{"kind":"context","sourceType":"film-reference"}],["Two women agree to exchange homes in an attempt to escape disappointing relationships.","The Holiday","2006","Romantic comedy","Kate Winslet","https://www.rottentomatoes.com/m/the_holiday",{"kind":"context","sourceType":"film-reference"}],["A silent visitor uses handwritten cards to express something at a friend's doorstep.","Love Actually","2003","Romantic comedy","Hugh Grant","https://www.rottentomatoes.com/m/love_actually",{"kind":"context","sourceType":"film-reference"}],["Two former sweethearts take a rowboat onto water crowded with white birds.","The Notebook","2004","Romantic drama","Ryan Gosling","https://www.rottentomatoes.com/m/notebook",{"kind":"context","sourceType":"film-reference"}],["A couple shapes wet clay together at a pottery wheel.","Ghost","1990","Romantic fantasy","Patrick Swayze","https://www.rottentomatoes.com/m/1031086-ghost",{"kind":"context","sourceType":"film-reference"}],["A weather reporter wakes to the same radio broadcast each morning.","Groundhog Day","1993","Fantasy comedy","Bill Murray","https://www.rottentomatoes.com/m/groundhog_day",{"kind":"context","sourceType":"film-reference"}],["A needy patient unexpectedly follows his psychiatrist to a family vacation.","What About Bob?","1991","Comedy","Bill Murray","https://www.rottentomatoes.com/m/what_about_bob",{"kind":"context","sourceType":"film-reference"}],["A boy in an adult body plays a giant floor piano in a toy store.","Big","1988","Fantasy comedy","Tom Hanks","https://www.rottentomatoes.com/m/big",{"kind":"context","sourceType":"film-reference"}],["A mysterious woman emerges from the sea and eventually reveals her unusual origin.","Splash","1984","Fantasy comedy","Daryl Hannah","https://www.rottentomatoes.com/m/splash",{"kind":"context","sourceType":"film-reference"}],["A disguised father juggles a business dinner and family meal in the same restaurant.","Mrs. Doubtfire","1993","Comedy","Robin Williams","https://www.rottentomatoes.com/m/mrs_doubtfire",{"kind":"context","sourceType":"film-reference"}],["Students stand on their desks to show respect for a departing teacher.","Dead Poets Society","1989","Drama","Robin Williams","https://www.rottentomatoes.com/m/dead_poets_society",{"kind":"context","sourceType":"film-reference"}],["A young genius unexpectedly solves an advanced problem on a university hallway blackboard.","Good Will Hunting","1997","Drama","Matt Damon","https://www.rottentomatoes.com/m/good_will_hunting",{"kind":"context","sourceType":"film-reference"}],["A reclusive author mentors a gifted young writer from the Bronx.","Finding Forrester","2000","Drama","Sean Connery","https://www.rottentomatoes.com/m/finding_forrester",{"kind":"context","sourceType":"film-reference"}],["A father receives life-changing news at a brokerage and joins the crowd outside.","The Pursuit of Happyness","2006","Drama","Will Smith","https://www.rottentomatoes.com/m/pursuit_of_happyness",{"kind":"context","sourceType":"film-reference"}],["A man sits at a bus stop and recounts his extraordinary life to strangers.","Forrest Gump","1994","Drama","Tom Hanks","https://www.rottentomatoes.com/m/forrest_gump",{"kind":"context","sourceType":"film-reference"}],["An inmate demonstrates an astonishing ability to relieve another person's suffering.","The Green Mile","1999","Drama fantasy","Michael Clarke Duncan","https://www.rottentomatoes.com/m/green_mile",{"kind":"context","sourceType":"film-reference"}],["A warden discovers something unexpected behind a poster in a prison cell.","The Shawshank Redemption","1994","Drama","Tim Robbins","https://www.rottentomatoes.com/m/shawshank_redemption",{"kind":"context","sourceType":"film-reference"}],["A man sails across an artificial sea until his boat reaches the edge of his world.","The Truman Show","1998","Drama comedy","Jim Carrey","https://www.rottentomatoes.com/m/truman_show",{"kind":"context","sourceType":"film-reference"}],["A stranded man loses the volleyball that has become his companion.","Cast Away","2000","Adventure drama","Tom Hanks","https://www.rottentomatoes.com/m/cast_away",{"kind":"context","sourceType":"film-reference"}],["A young man shares a lifeboat with a Bengal tiger after a shipwreck.","Life of Pi","2012","Adventure drama","Suraj Sharma","https://www.rottentomatoes.com/m/life-of-pi",{"kind":"context","sourceType":"film-reference"}],["A magazine employee rides a longboard down an empty Icelandic road.","The Secret Life of Walter Mitty","2013","Adventure comedy","Ben Stiller","https://www.rottentomatoes.com/m/the_secret_life_of_walter_mitty_2013",{"kind":"context","sourceType":"film-reference"}],["A concierge and lobby boy become entangled in the disappearance of a valuable painting.","The Grand Budapest Hotel","2014","Comedy drama","Ralph Fiennes","https://www.rottentomatoes.com/m/the_grand_budapest_hotel",{"kind":"context","sourceType":"film-reference"}],["Three fugitives unexpectedly become radio recording stars while traveling through the South.","O Brother, Where Art Thou?","2000","Adventure comedy","George Clooney","https://www.rottentomatoes.com/m/o_brother_where_art_thou",{"kind":"context","sourceType":"film-reference"}],["A pregnant police chief studies tire tracks in a snowy roadside crime scene.","Fargo","1996","Crime drama","Frances McDormand","https://static.rottentomatoes.com/m/fargo",{"kind":"context","sourceType":"film-reference"}],["A nervous storekeeper is asked to call a coin toss by a menacing stranger.","No Country for Old Men","2007","Crime thriller","Javier Bardem","https://www.rottentomatoes.com/m/no_country_for_old_men",{"kind":"context","sourceType":"film-reference"}],["A laid-back bowler demands compensation after a misunderstanding ruins his rug.","The Big Lebowski","1998","Comedy crime","Jeff Bridges","https://static.rottentomatoes.com/m/the_big_lebowski",{"kind":"context","sourceType":"film-reference"}],["Gym employees mistakenly believe a found data disc contains valuable secrets.","Burn After Reading","2008","Comedy crime","Brad Pitt","https://www.rottentomatoes.com/m/burn_after_reading",{"kind":"context","sourceType":"film-reference"}],["Two undercover operatives attempt to discover each other's identities inside Boston organizations.","The Departed","2006","Crime thriller","Leonardo DiCaprio","https://www.rottentomatoes.com/m/departed",{"kind":"context","sourceType":"film-reference"}],["A couple enters a nightclub through a kitchen and is given a special table.","Goodfellas","1990","Crime drama","Ray Liotta","https://www.rottentomatoes.com/m/1032176-goodfellas",{"kind":"context","sourceType":"film-reference"}],["A meticulous casino manager observes the gaming floor with surveillance staff.","Casino","1995","Crime drama","Robert De Niro","https://www.rottentomatoes.com/m/1067987-casino",{"kind":"context","sourceType":"film-reference"}],["A dedicated detective and a skilled criminal talk across a diner table.","Heat","1995","Crime thriller","Al Pacino","https://www.rottentomatoes.com/m/heat_1995",{"kind":"context","sourceType":"film-reference"}],["A casually dressed couple competes in a dance contest at a retro-themed restaurant.","Pulp Fiction","1994","Crime drama","John Travolta","https://www.rottentomatoes.com/m/pulp_fiction",{"kind":"context","sourceType":"film-reference"}],["Several criminals regroup in a warehouse after a robbery goes wrong.","Reservoir Dogs","1992","Crime thriller","Harvey Keitel","https://www.rottentomatoes.com/m/reservoir_dogs",{"kind":"context","sourceType":"film-reference"}],["A detective looks around his office and realizes details of a recent account were drawn from his surroundings.","The Usual Suspects","1995","Crime thriller","Gabriel Byrne","https://www.rottentomatoes.com/m/usual_suspects",{"kind":"context","sourceType":"film-reference"}],["A crew gathers around a fountain after completing an elaborate casino robbery.","Ocean's Eleven","2001","Heist comedy","George Clooney","https://www.rottentomatoes.com/m/oceans_eleven",{"kind":"context","sourceType":"film-reference"}],["A youthful impostor successfully passes himself off as a pilot.","Catch Me If You Can","2002","Crime comedy","Leonardo DiCaprio","https://www.rottentomatoes.com/m/catch_me_if_you_can",{"kind":"context","sourceType":"film-reference"}],["A student creates a provocative campus website after a breakup.","The Social Network","2010","Drama","Jesse Eisenberg","https://www.rottentomatoes.com/m/the-social-network",{"kind":"context","sourceType":"film-reference"}],["A salesman repeatedly tries to teach a group of recruits how to sell a pen.","The Wolf of Wall Street","2013","Biographical comedy","Leonardo DiCaprio","https://www.rottentomatoes.com/m/the_wolf_of_wall_street_2013",{"kind":"context","sourceType":"film-reference"}],["An eccentric investor in bare feet pores over mortgage records that others assume are safe.","The Big Short","2015","Financial drama","Christian Bale","https://www.rottentomatoes.com/m/the_big_short",{"kind":"context","sourceType":"film-reference"}],["A house lifts away from a city block beneath a huge bundle of balloons.","Up","2009","Animated adventure","Ed Asner","https://www.rottentomatoes.com/m/up",{"kind":"context","sourceType":"film-reference"}],["A reclusive ogre finds his swamp overrun by exiled fairy-tale characters.","Shrek","2001","Animated comedy","Mike Myers","https://www.rottentomatoes.com/m/shrek",{"kind":"context","sourceType":"film-reference"}],["Two factory workers try to return a little girl through a warehouse of moving doors.","Monsters, Inc.","2001","Animated comedy","John Goodman","https://www.rottentomatoes.com/m/monsters_inc",{"kind":"context","sourceType":"film-reference"}],["A fashion designer emphatically warns a superhero about the dangers of capes.","The Incredibles","2004","Animated adventure","Craig T. Nelson","https://www.rottentomatoes.com/m/the_incredibles",{"kind":"context","sourceType":"film-reference"}],["A queen creates an isolated ice palace high in the mountains.","Frozen","2013","Animated fantasy","Idina Menzel","https://www.rottentomatoes.com/m/frozen_2013",{"kind":"context","sourceType":"film-reference"}],["A street thief takes a princess on a nighttime ride aboard a flying carpet.","Aladdin","1992","Animated fantasy","Robin Williams","https://www.rottentomatoes.com/m/aladdin_1992",{"kind":"context","sourceType":"film-reference"}],["A young lion looks into the night sky and sees his father's form appear in the clouds.","The Lion King","1994","Animated adventure","James Earl Jones","https://www.rottentomatoes.com/m/the_lion_king",{"kind":"context","sourceType":"film-reference"}],["A young woman dances with an unlikely partner in a grand castle ballroom.","Beauty and the Beast","1991","Animated fantasy","Paige O'Hara","https://www.rottentomatoes.com/m/beauty_and_the_beast_1991",{"kind":"context","sourceType":"film-reference"}],["A boy plays a familiar song for his elderly great-grandmother to revive her memories.","Coco","2017","Animated fantasy","Anthony Gonzalez","https://www.rottentomatoes.com/m/coco_2017",{"kind":"context","sourceType":"film-reference"}],["A stern restaurant critic tastes a dish that instantly recalls a childhood memory.","Ratatouille","2007","Animated comedy","Patton Oswalt","https://www.rottentomatoes.com/m/ratatouille",{"kind":"context","sourceType":"film-reference"}]]};
const titles={NBA:'COURTSIDE CONFESSIONS',NFL:'GRIDIRON UNFILTERED',Movies:'SCRIPT FLIP'};
const colors={NBA:'#ff995c',NFL:'#62f6b3',Movies:'#ffd17d'};
const logoPaths={NBA:'./assets/courtside-confessions.webp',NFL:'./assets/gridiron-unfiltered.webp',Movies:'./assets/script-flip.webp'};
const style=document.createElement('style');style.textContent=`
.scopeQuotes{display:flex;flex-wrap:wrap;gap:7px;margin:8px auto;max-width:1332px}
.scopeQuotes button,#scopeQuoteGame button{font:750 14px system-ui;padding:12px;border-radius:10px;border:1px solid var(--q);color:#fff;background:#142033;cursor:pointer;min-height:44px}
.scopeQuotes{align-items:stretch;justify-content:center;gap:12px}
.scopeQuotes .quoteCard{display:flex;flex:1 1 230px;min-width:0;max-width:382px;flex-direction:column;align-items:center;gap:8px;padding:7px 7px 12px;background:linear-gradient(120deg,#101828,#292137);border:1px solid var(--q);box-shadow:0 5px 18px #0005;transition:transform .16s,box-shadow .16s}
.scopeQuotes .quoteCard:hover{transform:translateY(-2px);box-shadow:0 6px 22px #0009}
.scopeQuotes .quoteCard img{width:100%;max-width:100%;height:auto;aspect-ratio:3/2;object-fit:contain;border-radius:7px;background:#090c15}
.scopeQuotes .quoteCard span{color:var(--q);font-size:14px;text-align:center}
.scopeQuotes .quoteCard small{color:#e5e7ed;font-size:12px;letter-spacing:0}
@media(max-width:560px){.scopeQuotes .quoteCard{flex-basis:145px;max-width:100%;min-width:0}.scopeQuotes .quoteCard span{font-size:12px}}
@media(max-width:344px){.scopeQuotes .quoteCard{flex-basis:100%}}
#scopeQuoteGame .quoteBrand{display:block;width:min(190px,44vw);height:auto;aspect-ratio:3/2;object-fit:contain;margin:10px auto 0;border-radius:10px}
#scopeQuoteGame .quoteScope{display:block;color:var(--q);font-size:12px;letter-spacing:.07em;margin-top:7px}
#scopeQuoteGame .quoteKind{display:block;color:#fce4aa;letter-spacing:.08em;font-size:11px;font-weight:800;margin-top:7px}

#scopeQuoteGame{box-sizing:border-box;width:min(620px,94vw);max-height:88dvh;overflow:auto;margin:auto;padding:22px;background:linear-gradient(145deg,#101827,#211b30);color:white;border:1px solid var(--q);border-radius:20px;font:16px/1.5 system-ui}
#scopeQuoteGame::backdrop{background:#030713cc;backdrop-filter:blur(6px)}
#scopeQuoteGame h2{color:var(--q);font:900 clamp(22px,5vw,34px) system-ui}
#scopeQuoteGame blockquote{font:italic 800 clamp(19px,5vw,26px)/1.35 system-ui;margin:18px 0;padding:16px;border-left:4px solid var(--q)}
.scopeQuotes.movieQuotes{width:100%;margin:0;flex-basis:100%}
#scopeQuoteGame .quoteHints{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:6px}
#scopeQuoteGame .quoteHints button{overflow-wrap:anywhere;min-width:0}
#scopeQuoteGame .quoteClue{min-height:1.5em;margin:6px 0;color:#f8dfb0}
#scopeQuoteGame .quoteSource{display:block;color:#ffda90;margin:8px 0;overflow-wrap:anywhere}
#scopeQuoteGame select{max-width:100%;margin:6px 0;color:white;background:#142033;padding:9px;border-radius:8px;border:1px solid #667387;font:inherit}
#scopeQuoteGame .choices{display:grid;grid-template-columns:1fr 1fr;gap:8px}
#scopeQuoteGame button:disabled{opacity:.5;cursor:default}
#scopeQuoteGame button:focus-visible,.scopeQuotes button:focus-visible{outline:3px solid white;outline-offset:2px}
@media(max-width:480px){#scopeQuoteGame .choices{grid-template-columns:1fr}#scopeQuoteGame{padding:14px}#scopeQuoteGame .quoteHints button{font-size:12px;padding:8px}}
`;document.head.append(style);
const d=document.createElement('dialog');d.id='scopeQuoteGame';d.setAttribute('aria-label','Quote challenge');document.body.append(d);
const make=(tag,t)=>{const e=document.createElement(tag);e.textContent=t;return e};
const button=(t,fn)=>{const b=make('button',t);b.type='button';b.onclick=fn;return b};
const shuffle=a=>{a=[...a];for(let i=a.length-1;i>0;i--){let j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a};
const normalize=t=>String(t).normalize('NFKD').toLowerCase().replace(/\p{M}/gu,'').replace(/[^\p{L}\p{N}]/gu,'');
const keyOf=q=>normalize(q[0]);
const valid=q=>Array.isArray(q)&&q.length>=5&&q.slice(0,5).every(v=>typeof v==='string'&&v.trim())&&new Set(q.slice(2,5).map(normalize)).size===3;
for(const l of Object.keys(banks)){const keys=new Set();banks[l]=banks[l].filter(q=>{if(!valid(q)||keys.has(keyOf(q)))return false;keys.add(keyOf(q));return true})}
const memory=new Map();
const read=k=>{try{return localStorage.getItem(k)??memory.get(k)??null}catch{return memory.get(k)??null}};
const write=(k,v)=>{memory.set(k,String(v));try{localStorage.setItem(k,String(v))}catch{}};
const get=k=>Number(read(k))||0;
const readList=k=>{try{const v=JSON.parse(read(k)||'[]');return Array.isArray(v)?v.filter(x=>typeof x==='string'):[]}catch{return []}};
const sourceUrl=q=>{try{const u=new URL(q[5]);return u.protocol==='https:'?u:null}catch{return null}};
const levels=['All','Actual quotes','Original clues','Classic','More quotes','Pro','College'];
const isContext=q=>q[6]?.kind==='context';
const summaries=(bank,l)=>{const quotes=bank.filter(q=>!isContext(q)).length,clues=bank.length-quotes;return quotes+' '+(l==='Movies'?'movie lines':'quotes')+(clues?' · '+clues+' '+(l==='Movies'?'scene clues':'context clues'):'')};
const isCollege=q=>q[6]?.scope==='College';
function play(l,daily=false,level='All'){
 if(!Object.hasOwn(banks,l))return;
 d.style.setProperty('--q',colors[l]);d.setAttribute('aria-label',titles[l]+(l==='Movies'?' · End Credit Takes':''));if(!d.open)d.showModal();
 const full=banks[l],filtered=full.filter((q,i)=>level==='All'||(level==='Actual quotes'?!isContext(q):level==='Original clues'?isContext(q):level==='Classic'?i<6&&!isContext(q):level==='More quotes'?i>=6&&!isContext(q):level==='College'?isCollege(q):!isCollege(q))),bank=filtered.length?filtered:full,day=Math.floor(Date.now()/86400000);
 if(!bank.length){d.replaceChildren(button('Close ×',()=>d.close()),make('h2',titles[l]),make('p','No quotes available yet.'));return}
 const seenKey='scopeQuoteSeenV2:'+l;
 let seen=new Set(readList(seenKey));
 // Preserve the previous device history once, including older collection-specific progress.
 if(read(seenKey)===null){
  for(const v of levels)for(const q of readList('scopeQuoteSeen:'+l+':'+v))seen.add(normalize(q));
  write(seenKey,JSON.stringify([...seen]));
 }
 let fresh=bank.filter(q=>!seen.has(keyOf(q)));
 if(!daily&&!fresh.length){for(const q of bank)seen.delete(keyOf(q));fresh=bank;write(seenKey,JSON.stringify([...seen]))}
 // Finish the remaining distinct questions before starting a new rotation.
 const round=daily?[bank[day%bank.length]]:shuffle(fresh).slice(0,5);
 function remember(q){if(!daily){seen.add(keyOf(q));write(seenKey,JSON.stringify([...seen]))}}
 let i=0,score=0,streak=0,max=0;
 function base(){
  d.replaceChildren(button('Close ×',()=>d.close()));
  const logo=make('img','');logo.src=logoPaths[l];logo.alt='';logo.className='quoteBrand';logo.width=900;logo.height=600;d.append(logo,make('h2',titles[l]));
  if(l==='Movies')d.append(make('small','END CREDIT TAKES'));
  const label=make('label','Quote collection: '),sel=make('select','');
  sel.setAttribute('aria-label','Quote collection');
  for(const v of levels.filter(v=>(l!=='Movies'||!['Pro','College'].includes(v))&&(v!=='Original clues'||full.some(isContext)))){const o=make('option',v==='All'?'All questions':v==='Actual quotes'?(l==='Movies'?'Actual movie lines':'Actual quotes'):v==='Original clues'?(l==='Movies'?'Original scene clues':'Original context clues'):v==='Pro'?(l==='NBA'?'NBA / Pro':'NFL / Pro'):v==='College'?(l==='NBA'?'College basketball':'College football'):v);o.value=v;sel.append(o)}
  sel.value=level;sel.onchange=()=>play(l,false,sel.value);label.append(sel);
  d.append(label,make('small',bank.length+' unique questions · '+summaries(bank,l)+' · '+bank.filter(q=>sourceUrl(q)).length+' source links'));
 }
 function ask(){
  base();let hints=0,locked=false;const q=round[i];const revealed=new Set();
  if(l!=='Movies'){const tag=make('small',isCollege(q)?(l==='NBA'?'COLLEGE BASKETBALL':'COLLEGE FOOTBALL'):l);tag.className='quoteScope';d.append(tag)}
  const context=isContext(q),kind=make('small',context?(l==='Movies'?'ORIGINAL SCENE CLUE · NOT DIALOGUE':'ORIGINAL CONTEXT CLUE · NOT A QUOTE'):(l==='Movies'?'ACTUAL MOVIE LINE':'ACTUAL QUOTE'));kind.className='quoteKind';d.append(kind);
  d.append(make('p',(daily?'Daily challenge':'Round')+' · '+(i+1)+' / '+round.length+' · '+score+' points'),make('p',context?(l==='Movies'?'Which movie contains this scene?':'Which player or coach fits this context?'):(l==='Movies'?'What movie is this from?':'Who said this?')),make('blockquote',context?q[0]:'“'+q[0]+'”'));
  const hintBar=make('div','');hintBar.className='quoteHints';hintBar.setAttribute('aria-label','Three available hints');
  const clue=make('p','');clue.className='quoteClue';clue.setAttribute('aria-live','polite');
  const value=make('small','Correct answer: 100 points. Each hint costs 25.');
  for(let n=0;n<3;n++){
   const help=button('Hint '+(n+1)+' · −25',()=>{
    if(locked||revealed.has(n))return;
    revealed.add(n);hints++;help.disabled=true;help.textContent='Hint '+(n+1)+' revealed';
    clue.textContent=[...revealed].sort((a,b)=>a-b).map(j=>'Hint '+(j+1)+': '+q[j+2]).join(' • ');
    value.textContent='Correct answer: '+(100-hints*25)+' points.';
   });
   help.setAttribute('aria-label','Reveal hint '+(n+1));hintBar.append(help)
  }
  d.append(hintBar,clue,value);
  const choices=make('div','');choices.className='choices';const feedback=make('p','');feedback.setAttribute('aria-live','polite');
  // Use all answers in the category, so a tiny end-of-rotation pool still has four options.
  const wrong=shuffle([...new Map(full.filter(x=>normalize(x[1])!==normalize(q[1])).map(x=>[normalize(x[1]),x[1]])).values()]).slice(0,3);
  for(const a of shuffle([q[1],...wrong])){
   choices.append(button(a,()=>{
    if(locked)return;locked=true;remember(q);
    for(const b of hintBar.children)b.disabled=true;
    for(const b of choices.children){b.disabled=true;if(b.textContent===q[1])b.style.borderColor='#62f6b3'}
    const hit=a===q[1],earned=hit?100-hints*25:0;score+=earned;streak=hit?streak+1:0;max=Math.max(max,streak);
    feedback.textContent=(hit?'Correct! +'+earned+' points. ':'Answer: ')+q[1]+' · '+q.slice(2,5).join(' • ');
    const url=sourceUrl(q);
    if(url){const link=make('a',(context?(l==='Movies'?'Film reference':'Context reference'):'Attribution source')+' ↗ ('+url.hostname.replace(/^www\./,'')+')');link.href=url.href;link.target='_blank';link.rel='noopener noreferrer';link.className='quoteSource';d.append(link)}
    else {const note=make('small','Legacy quote · attribution source not yet checked.');note.className='quoteSource';d.append(note)}
    const next=button(i+1===round.length?'Results':'Next →',()=>{i++;i===round.length?finish():ask()});d.append(next);next.focus();
   }))
  }
  d.append(choices,feedback);
 }
 function finish(){
  base();const key='scopeQuoteBest:'+l+(daily?':daily':''),best=Math.max(get(key),score);write(key,best);
  d.append(make('h3',score+' / '+round.length*100+' points'),make('p','Device best: '+best+' · Longest streak: '+max),make('p',score===round.length*100?'Perfect round!':'Keep playing!'),button('Play again',()=>play(l,false,level)),button('Daily challenge',()=>play(l,true)),button('Share result',async()=>{
   const shareUrl=new URL(location.href);shareUrl.searchParams.set('quotes',l);if(l==='Movies'){shareUrl.searchParams.set('movies','1');shareUrl.hash='home'}
   const msg=titles[l]+' — '+score+'/'+round.length*100+' points! '+shareUrl.href;
   try{if(navigator.share)await navigator.share({text:msg});else{await navigator.clipboard.writeText(msg);d.append(make('p','Result copied.'))}}catch{d.append(make('p',msg))}
  }));
 }
 ask();
}
function shelf(anchor,leagues,inside=false){
 if(!anchor)return;const bar=make('div','');bar.className='scopeQuotes'+(inside?' movieQuotes':'');
 for(const l of leagues){
  const label=titles[l]+' · '+banks[l].length+' '+(banks[l].some(isContext)?'questions':l==='Movies'?'movie lines':'quotes')+' ↗';
  const b=button('',()=>play(l));b.className='quoteCard';b.setAttribute('aria-label',label);b.style.setProperty('--q',colors[l]);
  const logo=make('img','');logo.src=logoPaths[l];logo.alt=titles[l];logo.width=900;logo.height=600;logo.loading='lazy';
  b.append(logo,make('span',banks[l].length+' '+(banks[l].some(isContext)?'questions':l==='Movies'?'movie lines':'quotes')+' · Play now ↗'));
  if(banks[l].some(isContext))b.append(make('small',summaries(banks[l],l)));
  if(l!=='Movies')b.append(make('small',banks[l].filter(isCollege).length+' college · '+banks[l].filter(q=>!isCollege(q)).length+' pro'));
  bar.append(b)
 }
 if(inside)anchor.append(bar);else anchor.after(bar);
}
const home=document.querySelector('#home .nrShelf');shelf(home,['NBA','NFL']);
shelf(document.querySelector('.fsStudio .nrShelf'),[document.getElementById('app')?'NFL':'NBA']);
const movieStrip=document.querySelector('#home #movieStrip');shelf(movieStrip,['Movies'],true);
const mode=new URLSearchParams(location.search).get('quotes');
if(Object.hasOwn(banks,mode)){document.querySelector('#scopePopup[open]')?.close();if(mode==='Movies'&&movieStrip)movieStrip.scrollIntoView({block:'center'});play(mode)}
})();

;(()=>{
 // Keep the two sport gateways and the existing Full Scope artwork above every
 // editorial, game and score shelf. Move the original nodes to preserve links.
 const home=document.getElementById('home');
 const menu=home?.querySelector('.scopeTop');
 const arena=home?.querySelector('.arena');
 if(!menu||!arena)return;
 const seal=arena.querySelector('.seal'),tag=arena.querySelector('.tag'),orbit=arena.querySelector('.orbit');
 if(!seal||!tag)return;
 const brand=document.createElement('div');brand.className='scopeHeroBrand';
 brand.append(seal);if(orbit)brand.append(orbit);brand.append(tag);arena.append(brand);
 arena.classList.add('scopeHeroFirst');
 menu.after(arena);
 const style=document.createElement('style');
 style.textContent=`
 #home .arena.scopeHeroFirst{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1.16fr) minmax(0,1fr);grid-template-areas:"hoops brand football";gap:0;margin:0 auto 18px;max-width:1332px;padding:0;border:1px solid #ffffff30;border-radius:18px;overflow:hidden;background:radial-gradient(ellipse at 50% 36%,#233242,#080e1b 57%)}
 #home .scopeHeroFirst .lane{grid-area:hoops;min-height:clamp(320px,32vw,440px);padding:24px 20px;align-items:flex-start;min-width:0}
 #home .scopeHeroFirst .lane:nth-child(2){grid-area:football;align-items:flex-end}
 #home .scopeHeroFirst .lane b{font-size:clamp(22px,3vw,45px);max-width:100%;white-space:nowrap;margin-bottom:16px}
 #home .scopeHeroFirst .scopeHeroBrand{grid-area:brand;position:relative;isolation:isolate;display:flex;flex-direction:column;justify-content:center;align-items:center;min-width:0;overflow:hidden;padding:8px 5px 18px}
 #home .scopeHeroFirst .seal{position:relative;left:auto;top:auto;transform:none;width:100%;max-width:485px;aspect-ratio:1;object-fit:contain;mask-image:radial-gradient(ellipse,#000 60%,transparent 78%);z-index:2}
 #home .scopeHeroFirst .orbit{width:92%;max-width:440px;top:46%;left:50%}
 #home .scopeHeroFirst .tag{position:relative;top:auto;left:auto;transform:none;text-align:center;margin:-12px 8px 0;z-index:3}
 #home .scopeHeroFirst .tag h1{font-size:clamp(18px,2vw,29px);margin:3px 0}
 #home .scopeHeroFirst .tag span{font-size:12px;letter-spacing:.23em}
 #home .scopeHeroFirst + .nrShelf{margin-top:12px}
 @media(max-width:760px){
 #home .arena.scopeHeroFirst{grid-template-columns:minmax(0,1fr) minmax(0,1fr);grid-template-areas:"brand brand" "hoops football";gap:10px;border:0;padding:0;background:none;overflow:visible;margin-bottom:16px}
 #home .scopeHeroFirst .scopeHeroBrand{padding:0 0 9px;background:radial-gradient(ellipse at center,#1f3040,transparent 72%);border-radius:14px}
 #home .scopeHeroFirst .seal{width:min(68vw,300px);max-width:100%;mask-image:radial-gradient(ellipse,#000 61%,transparent 78%)}
 #home .scopeHeroFirst .tag{margin:-15px 0 0}
 #home .scopeHeroFirst .tag h1{font-size:23px}
 #home .scopeHeroFirst .orbit{display:none}
 #home .scopeHeroFirst .lane,#home .scopeHeroFirst .lane:nth-child(2){min-height:210px;padding:14px 10px 43px;align-items:flex-start;border-radius:12px}
 #home .scopeHeroFirst .lane b{font-size:clamp(16px,4.3vw,31px);white-space:normal;line-height:1.05;margin:6px 0}
 #home .scopeHeroFirst .lane small:last-child{right:auto;left:10px;bottom:10px;min-height:30px;padding:7px 9px}
 #home .scopeHeroFirst .lane small:first-child{font-size:11px;gap:4px}
 #home .scopeHeroFirst .lane small:first-child:before{width:18px;height:8px}
 }
 @media(max-width:345px){#home .arena.scopeHeroFirst{grid-template-columns:1fr;grid-template-areas:"brand" "hoops" "football"}#home .scopeHeroFirst .lane,#home .scopeHeroFirst .lane:nth-child(2){min-height:168px}}
 `;
 document.head.append(style);
})();
