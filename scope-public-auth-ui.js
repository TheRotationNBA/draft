/* Only shown when the public registration launch and security site key are configured. */
;(()=>{'use strict';const P=window.ScopePublicAuth,D=window.ScopeDisplayName,C=window.ScopeCaptcha,$=id=>document.getElementById(id);
const panel=$('public-auth-options');if(!P?.enabled||!C?.required||!panel)return;
panel.hidden=false;const mode=$('account-registration-mode');if(mode)mode.textContent='Public account creation and email verification are available below.';let active=null,challenge=null,busy=false;
const forms=['signup','recover','resend'].map(k=>[$('public-'+k),k]),status=$('public-auth-status');
const msg=t=>{status.textContent=t};
function open(kind){if(busy)return;if(challenge)challenge.remove();challenge=null;active=kind;for(const [form,k] of forms)form.hidden=k!==kind;msg('');const form=$('public-'+kind);challenge=C.mount(form.querySelector('.public-captcha'),'account_'+kind);form.querySelector('input').focus()}
for(const [,k] of forms)$('public-show-'+k).onclick=()=>open(k);
for(const [form,k] of forms)form.onsubmit=async e=>{e.preventDefault();if(busy||active!==k)return;const f=form.elements;let token;try{token=challenge.consume()}catch(x){msg(x.message);return}busy=true;form.querySelector('button[type=submit]').disabled=true;msg('Working…');try{let result;if(k==='signup'){const name=f.display.value,p=f.password.value,q=f.confirm.value;f.password.value='';f.confirm.value='';result=await P.signUp(f.email.value,p,q,name,token);try{D.write(localStorage,name)}catch{};window.dispatchEvent(new Event('scopeonboardingoffer'))}else result=await P[k==='recover'?'recover':'resend'](f.email.value,token);form.reset();msg(result)}catch(x){msg(x.message||'Account email service unavailable.')}finally{challenge.reset();busy=false;form.querySelector('button[type=submit]').disabled=false}};
})();
