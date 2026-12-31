/* Optional guide invitation only; no automatic overlay and no tracking or network calls. */
;(function(root){
'use strict';
const KEY='scopeStartGuideDismissedV1';
function dismissed(store){try{return store?.getItem(KEY)==='yes'}catch{return false}}
function hideInvitation(store){try{store?.setItem(KEY,'yes');return dismissed(store)}catch{return false}}
if(typeof module==='object'&&module.exports)module.exports={KEY,dismissed,hideInvitation};
const d=root.document;if(!d)return;
const home=d.getElementById('home'),top=(home?.querySelector('.fsCoverage')||home?.querySelector('.scopeTop'));if(!top||d.getElementById('scope-start-invite'))return;
let store;try{store=root.localStorage}catch{}
const holder=d.createElement('aside');holder.id='scope-start-invite';holder.className='scope-start-invite';holder.setAttribute('aria-label','Getting started');
const msg=d.createElement('span');msg.textContent='New to The Full Scope?';
const link=d.createElement('a');link.href='./start-here.html';link.textContent='Start here';
const button=d.createElement('button');button.type='button';button.textContent='Dismiss';
function compact(){msg.hidden=true;button.hidden=true;holder.classList.add('compact')}
if(dismissed(store))compact();
button.addEventListener('click',()=>{hideInvitation(store);compact();link.focus()});link.addEventListener('click',()=>{hideInvitation(store);compact()});
holder.append(msg,link,button);top.after(holder);
})(typeof window!=='undefined'?window:globalThis);
