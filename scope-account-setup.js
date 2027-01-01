/* Consume the URL fragment before rendering, never store tokens or passwords. */
;(()=>{
'use strict';
const C=window.ScopeEmailSetupCore,config=window.ScopeAccountConfig;
let session=C?.parse(location.hash,location.search);
try{history.replaceState(null,'',location.pathname)}catch{session=null}
const client=session&&C?.create(config,fetch.bind(window),session);session=null;
function mount(){
 const get=id=>document.getElementById(id),form=get('setup-form'),save=get('setup-save'),status=get('setup-status'),pass=get('setup-password'),confirm=get('setup-confirm'),success=get('setup-success'),heading=get('setup-heading');
 const msg=t=>{status.textContent=t};let saving=false;
 if(!client){msg('No valid account email link found. Open a fresh invitation, verification or recovery link.');return}
 client.verify().then(async v=>{if(v.kind==='signup'){await client.finishVerifiedSignup();heading.textContent='Email verified. Welcome to The Full Scope!';msg('Your email is confirmed. Sign in with the password you chose.');get('setup-success-text').textContent='Your email has been verified. You can sign in now.';success.hidden=false;return}heading.textContent=v.kind==='invite'?'Welcome to The Full Scope':'Reset your Full Scope password';msg('Verified email: '+v.email+'. Choose your own password.');form.hidden=false;pass.focus()}).catch(e=>msg(e.message||'Email link could not be verified.'));
 form.onsubmit=async e=>{e.preventDefault();if(saving)return;
  if(!C.validPassword(pass.value,confirm.value)){msg('Passwords must match and contain 12 or more characters (at most 72 bytes).');return}
  const a=pass.value,b=confirm.value;pass.value='';confirm.value='';save.disabled=true;saving=true;msg('Saving your password…');
  try{await client.update(a,b);form.hidden=true;success.hidden=false;msg('Password saved securely.')}catch(e){msg(e.message||'Password change could not be confirmed.');pass.focus()}finally{save.disabled=false;saving=false}
 };
 window.addEventListener('pagehide',()=>client.clear(),{once:true});
}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',mount,{once:true});else mount()
})();
