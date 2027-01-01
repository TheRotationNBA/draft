/* Public editorial hub: publisher-approved snapshot only, real archive links, local promo artwork. */
;(()=>{
'use strict';
const C=window.ScopeEditorialGrowth,posts=window.ScopeNickArticles||[],$=id=>document.getElementById(id);
const E=(tag,text='',cls='')=>{const x=document.createElement(tag);if(text)x.textContent=text;if(cls)x.className=cls;return x};
const A=(text,url,cls='button')=>{const x=E('a',text,cls);x.href=url;return x};
const B=(text,fn)=>{const x=E('button',text);x.type='button';x.onclick=fn;return x};
function status(s){$('status').textContent=s}
async function share(p){
 const url=C.articleURL(p.slug);
 try{if(navigator.share){await navigator.share({title:p.title,url});status('Article shared using your device.');return}
 if(navigator.clipboard?.writeText){await navigator.clipboard.writeText(url);status('Article link copied.');return}
 }catch(e){if(e?.name==='AbortError')return}
 status('Copy this article link: '+url);
}
function graphic(p){
 const canvas=document.createElement('canvas');canvas.width=canvas.height=1080;const ctx=canvas.getContext('2d');if(!ctx){status('Graphic unavailable on this device.');return}
 const g=ctx.createLinearGradient(0,0,1080,1080);g.addColorStop(0,'#071321');g.addColorStop(.45,'#124457');g.addColorStop(1,'#321c3f');ctx.fillStyle=g;ctx.fillRect(0,0,1080,1080);
 for(const [i,color] of ['#69f2db','#ff86b0','#ffc275'].entries()){ctx.fillStyle=color;ctx.fillRect(72+i*313,70,290,14);ctx.fillRect(72+i*313,990,290,14)}
 ctx.fillStyle='#8fffee';ctx.font='700 32px system-ui';ctx.fillText('THE FULL SCOPE  /  THE ROTATION',72,141);ctx.font='700 28px system-ui';ctx.fillStyle='#ffd099';ctx.fillText(p.league+'  ·  BY NICK TORREY',72,237);
 let size=76,lines;do{ctx.font='800 '+size+'px system-ui';lines=C.wrapText(p.title,x=>ctx.measureText(x).width,914);if(lines.length*(size*1.17)<=535)break;size-=4}while(size>=32);
 ctx.fillStyle='#ffffff';lines.forEach((line,i)=>ctx.fillText(line,72,329+i*size*1.17));
 ctx.fillStyle='#aafbe7';ctx.font='700 30px system-ui';ctx.fillText('READ THE ORIGINAL ARTICLE',72,860);
 ctx.fillStyle='#e7eaf4';ctx.font='600 27px system-ui';C.wrapText(C.articleURL(p.slug),x=>ctx.measureText(x).width,914).slice(0,2).forEach((line,i)=>ctx.fillText(line,72,906+i*31));
 canvas.toBlob(blob=>{if(!blob){status('Graphic export failed.');return}const a=document.createElement('a');const u=URL.createObjectURL(blob);a.href=u;a.download='full-scope-'+p.slug+'.png';document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(u),1000);status('Graphic downloaded. Pair it with the exact article link using Share link.')},'image/png');
}
function card(p,extra){const n=E('article','','article');
 const title=E('h3');title.append(A(p.title,C.articleURL(p.slug),'articleTitle'));n.append(E('small',p.league+' · '+p.date),title);if(extra)n.append(E('strong',extra,'rank'));
 const row=E('div','','row');row.append(A('Read article ↗',C.articleURL(p.slug),'button primary'),B('Share link',()=>share(p)),B('Download graphic',()=>graphic(p)),A('Share preview page ↗','./article-previews/'+p.slug+'.html'));n.append(row);return n;
}
function paint(){
 const query=$('search').value.trim().toLowerCase(),league=$('league').value;
 const matched=posts.filter(p=>(league==='All'||p.league===league)&&[p.title,p.league,p.date].join(' ').toLowerCase().includes(query));
 $('articles').replaceChildren(...(matched.length?matched.map(p=>card(p)):[E('p','No matching published articles.')]))
}
$('search').oninput=paint;$('league').onchange=paint;paint();
async function popularity(){
 const target=$('popular');
 try{
 const r=await fetch('./editorial-popularity.json',{cache:'no-cache',credentials:'same-origin',signal:AbortSignal.timeout(10000)});if(!r.ok)throw Error();
 const snapshot=C.validateSnapshot(await r.json(),posts);
 if(!snapshot){target.replaceChildren(E('p','No approved publisher readership report is available. Browse the published archive below; it is not ranked by reads.','note'));return}
 const ranked=C.ranked(snapshot,posts),title=snapshot.metric==='Unique readers'?'Most-read among reported articles':'Most-viewed among reported articles';
 const cards=E('div','','grid');ranked.forEach(r=>cards.append(card(r.post,'#'+r.rank+' · '+r.count.toLocaleString()+' '+snapshot.metric.toLowerCase())));
 const badges=E('div','','row reportBadges');[snapshot.source,snapshot.metric,snapshot.start+' to '+snapshot.end,'Staff-approved '+snapshot.approvedOn].forEach(x=>badges.append(E('small',x,'reportBadge')));target.replaceChildren(E('h3',title),badges,E('p','Coverage: '+ranked.length+' of '+posts.length+' catalog articles. Counts are publisher-source reported and staff-reviewed, not independently measured by this site.'),cards);
 }catch{target.replaceChildren(E('p','The approved publisher report could not be loaded. No ranking is inferred.','note'))}
}
popularity();
})();
