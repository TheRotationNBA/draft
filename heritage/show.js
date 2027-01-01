window.showHeritage=(root,t)=>{
 const d=window.heritageData[t.abbr];
 if(t.league!=='NBA'||!d)return;
 const box=document.createElement('section');
 box.className='franchise-art';
 const official={"Bango": "https://www.nba.com/bucks/gallery/bangos-all-star-photos", "Burnie": "https://www.nba.com/heat/entertainment/burnie", "Blaze": "https://www.nba.com/blazers/mascots", "Champ": "https://www.nba.com/mavs/mascots", "Grizz": "https://www.nba.com/grizzlies/grizz", "Pierre the Pelican": "https://www.nba.com/pelicans/gallery/pierre-pelican"};
 const photos=window.teamPhotos||{};
 const archive=t.abbr==='SAS'?['Retired Spurs jerseys','Spurs title banners']:[];
 const photo=n=>`<figure><div><img class="real" style="object-position:${photos[n][0]===13?100:50}% 24%" src="./heritage/photos/${photos[n][0]}.jpg" alt="Photograph of ${esc(n)}"></div><figcaption>${esc(n)}</figcaption></figure>`;
 const gold='<svg viewBox="0 0 60 84" width="46" role="img" aria-label="Championship trophy"><path fill="#cb8f35" d="M11 80v-8h6L34 24h10l-3 48h8v8Z"/><path fill="#ffe9a4" d="M20 72 35 24h4l-9 48Z"/><circle cx="27" cy="23" r="20" fill="#f7cd68"/><path d="M9 15Q27 34 45 15M20 5Q39 20 20 41M10 32Q27 12 42 10" fill="none" stroke="#905712" stroke-width="2"/></svg>';
 const esc=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;');
 box.innerHTML=`<small>FRANCHISE HERITAGE · TEAM ARCHIVE</small>
 <h2>${esc(t.name)} through the years</h2>
 <div class="ha-portraits">${d.names.map((n,i)=>photos[n]?photo(n):`<figure><div><img alt="Illustration of ${esc(n)}" src="./heritage/${d.sheet}.webp" style="width:${d.cols*100}%;left:-${(i%d.cols)*100}%;top:-${(d.row+Math.floor(i/d.cols))*100}%"></div><figcaption>${esc(n)} · AI illustration<br><a href="${official[n]}">View official photos</a></figcaption></figure>`).join('')}</div>
 <h3>NBA franchise championships · ${d.years.length}</h3><div class="ha-cups">${d.years.map(y=>`<strong>${gold}${y}</strong>`).join('')||'No NBA championships yet.'}</div>
 ${t.abbr==="OKC"?"<p>1979 and the honors before Nick Collison belong to the Seattle SuperSonics era.</p>":""}<details ${t.abbr==='SAS'?'open':''}><summary>In the rafters · Retired numbers &amp; honors</summary>
 <div class="ha-roof">${d.jerseys.map(([num,n])=>`<figure><b class="${num.length>2?"long":""}">${esc(num)}</b><figcaption>${esc(n)}</figcaption></figure>`).join('')||'No franchise-specific numbers retired.'}</div>
 <p>${t.abbr==='SAS'?'Coach Gregg Popovich is honored separately for 1,390 regular-season wins. ':''}The NBA also retired Bill Russell’s No. 6 league-wide.</p></details>
 ${archive.length?`<h3>From the archives</h3><div class="ha-portraits ha-archive">${archive.map(photo).join('')}</div>`:''}
 <details class="ha-credit"><summary>Photo credits &amp; licenses</summary>
 <p>Wikimedia Commons photographs resized for display. Each retains its linked license. Select a name for the original file and attribution history.</p>
 ${[...d.names,...archive].filter(n=>photos[n]).map(n=>{const [,url,by,lic,link]=photos[n];return `<p><a href="${url}">${esc(n)}</a> · ${esc(by)} · <a href="${link}">${esc(lic)}</a></p>`}).join('')}</details>
 <small>Illustrated trophies and rafters · <a href="${d.source}">Team honors</a> · <a href="https://www.nba.com/news/history-nba-champions">Title history</a></small>`;
 root.append(box)
}
