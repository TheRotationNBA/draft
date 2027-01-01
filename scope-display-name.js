/* Optional device-local display name. Never derived from an email or auth token. */
;(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.ScopeDisplayName=api})(typeof window!=='undefined'?window:globalThis,function(){
'use strict';
const KEY='scopeAccountProfileV1';
function normalize(value){
 if(typeof value!=='string')return null;
 const name=value.normalize('NFC').trim().replace(/ {2,}/g,' ');
 if(!name)return '';
 if(name.length>60||/^[a-f0-9]{48,}$/i.test(name)||/(?:HQ-|UN-)[A-Za-z0-9_-]{30,}/i.test(name)||!/\p{L}/u.test(name)||!/^[\p{L}\p{M}\p{N} .'’_-]+$/u.test(name)||/(?:password|access[_ -]?token|refresh[_ -]?token|private[_ -]?key)\s*[:=]/i.test(name))return null;
 return name;
}
function read(storage){try{return normalize(JSON.parse(storage.getItem(KEY)||'""'))||''}catch{return ''}}
function write(storage,value){const name=normalize(value);if(name===null)throw Error('Use a name or nickname, not an email address or private information.');storage.setItem(KEY,JSON.stringify(name));return name}
function mount(panel,storage,top){
 const heading=panel.querySelector('h1'),kicker=panel.querySelector('.sc-kicker'),actions=panel.querySelector('.sc-actions');
 if(!heading||!kicker||!actions)return;
 const doc=panel.ownerDocument,make=(tag,text)=>{const el=doc.createElement(tag);if(text)el.textContent=text;return el};
 const topGreeting=top&&make('p'),topActions=top&&make('div');
 if(top){topGreeting.className='sc-top-greeting';topGreeting.setAttribute('aria-live','polite');topActions.className='sc-top-welcome-actions';top.append(topGreeting,topActions);top.hidden=false}
 const form=make('form'),label=make('label','What should we call you?'),input=make('input'),save=make('button','Save display name'),edit=make('button'),cancel=make('button','Cancel'),status=make('p');
 form.className='sc-welcome-form';label.htmlFor='scope-welcome-name';input.id='scope-welcome-name';input.placeholder='First name or nickname';input.maxLength=60;input.autocomplete='nickname';input.type='text';
 save.type='submit';save.className='sc-button';edit.type=cancel.type='button';edit.className=cancel.className='sc-button';status.className='sc-welcome-status';status.setAttribute('role','status');heading.setAttribute('aria-live','polite');
 let name=read(storage);
 function paint(){heading.textContent=name?'Welcome, '+name:'My Full Scope';if(topGreeting)topGreeting.textContent=name?'Welcome, '+name:'Welcome to My Full Scope';kicker.textContent=name?'My Full Scope · Your sports hub':'Your sports hub';edit.textContent=name?'Edit display name':'Personalize your welcome';input.value=name;}
 function toggle(open){form.hidden=!open;edit.setAttribute('aria-expanded',String(open));if(open)input.focus()}
 edit.setAttribute('aria-controls','scope-welcome-form');form.id='scope-welcome-form';form.hidden=true;
 const note=make('p','Saved on this device. You can change or clear it any time.');note.className='sc-welcome-status';form.append(label,input,save,cancel,note,status);if(topActions){topActions.append(edit);top.append(form)}else{actions.append(edit);actions.after(form)}
 edit.addEventListener('click',()=>{status.textContent='';input.value=name;toggle(form.hidden)});
 cancel.addEventListener('click',()=>{status.textContent='';toggle(false);edit.focus()});
 form.addEventListener('submit',ev=>{ev.preventDefault();try{name=write(storage,input.value);paint();toggle(false);edit.focus()}catch(e){status.textContent=e.message||'Unable to save the display name on this device.'}});
 paint();edit.setAttribute('aria-expanded','false');
}
return Object.freeze({KEY,normalize,read,write,mount});
});
