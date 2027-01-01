;(()=>{
const basketball=window.showHeritage;
window.showHeritage=(root,t)=>{
 if(t.league!=='NFL')return basketball(root,t);
 const d=window.footballHistory?.[t.abbr];
 if(!d)return;
 const node=document.createElement('section');
 node.className='franchise-art gridiron-history';
 const esc=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('"','&quot;');
 const figure=([id,name])=>`<figure><div><img class="real" src="./heritage/nfl/${id}.jpg" alt="${esc(name)}"></div><figcaption>${esc(name)}${[181,182,190,191].includes(id)?` · <a href="./heritage/nfl/${id}.jpg">Open photograph</a>`:''}</figcaption></figure>`;
 const credit=([id,name,url,author,license,link])=>`<p><a href="${esc(url)}">${esc(name)}</a> · ${esc(author)} · <a href="${esc(link)}">${esc(license)}</a></p>`;
 node.innerHTML=`<small>FRANCHISE HERITAGE · NFL PHOTO ARCHIVE</small>
 <h2>${esc(t.name)} through the years</h2>
 <div class="ha-portraits">${d.people.map(figure).join('')}</div>
 <h3>Super Bowl victories · ${d.wins.length}</h3>
 ${d.wins.length?`<div class="season-years">${d.wins.map(y=>`<strong>${y}</strong>`).join('')}</div><small>Championship seasons through 2025</small>`:'<p>No Super Bowl wins through the 2025 season.</p>'}
 ${d.archive.length?`<div class="ha-portraits football-archive">${d.archive.map(figure).join('')}</div>`:''}
 ${d.wins.length&&!d.archive.some(([id])=>id<=161||[171,181,182,190,191].includes(id))?'<p>See the trophy in the linked photo archive.</p>':''}
 ${d.reference?`<p><a class="team-photos" href="${esc(d.reference[0])}">External photo · ${esc(d.reference[1])}</a></p>`:''}
 <details><summary>${esc(d.title)}</summary>
 ${d.special?`<p>${t.abbr==='LV'?'':'Selected honorees · '}${esc(d.special)}</p>`:`<ul class="sas-list">${d.retired.map(([n,num])=>`<li><strong>${num}</strong> · ${esc(n)}</li>`).join('')}</ul>`}
 <a href="${esc(d.source)}">Honors history</a></details>
 <details class="ha-credit"><summary>Photo credits &amp; licenses</summary>
 <p>Select a caption for the source and attribution. Wikimedia Commons photos are resized for display. Archival stills are credited to the White House.</p>
 ${[...d.people,...d.archive].map(credit).join('')}</details>
 <small><a href="https://www.profootballhof.com/football-history/hall-of-famers-in-the-super-bowl">Super Bowl history</a></small>`;
 root.append(node);
};
})();
