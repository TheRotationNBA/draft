"""Local browser with synthetic Turnstile and Auth. No live credentials, emails or writes."""
import functools,http.server,threading,os
from pathlib import Path
from playwright.sync_api import sync_playwright,expect
from datetime import datetime,timezone
ROOT=Path(__file__).resolve().parent.parent
class Quiet(http.server.SimpleHTTPRequestHandler):
 def log_message(self,*args):pass
server=http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(Quiet,directory=str(ROOT)))
threading.Thread(target=server.serve_forever,daemon=True).start()
base=f'http://127.0.0.1:{server.server_port}'
cfg="window.ScopeAccountConfig={enabled:true,fanCompetitionEnabled:false,publicSignupEnabled:true,turnstileSiteKey:'fixture_site_key_123456',url:'https://ttgtgkurnnfimdwaknsb.supabase.co',publishableKey:'sb_publishable_fixture'};"
captcha="""(()=>{let widgets=new Map(),counter=0;window.turnstile={render:(el,opts)=>{let id=++counter,button=document.createElement('button');button.type='button';button.textContent='Complete simulated security check';button.onclick=()=>opts.callback('fixture-only-captcha-token');el.append(button);widgets.set(id,{el,opts});return id},reset:()=>{},remove:id=>{widgets.get(id)?.el.replaceChildren();widgets.delete(id)},isExpired:()=>false}})();"""
uid='11111111-1111-4111-8111-111111111111'
user={'id':uid,'email':'mock@example.test','is_anonymous':False,'email_confirmed_at':'2027-01-01T00:00:00Z'}
headers={'access-control-allow-origin':'*','access-control-allow-headers':'*','access-control-allow-methods':'GET,POST,PUT,OPTIONS'}
with sync_playwright() as p:
 browser=p.chromium.launch(executable_path=os.getenv("CHROMIUM_PATH"))
 for width in [390,1440]:
  ctx=browser.new_context(viewport={'width':width,'height':844},service_workers='block');page=ctx.new_page();page.set_default_timeout(15000);calls=[]
  def mock(r):
   q=r.request;url=q.url
   if url.startswith('https://challenges.cloudflare.com/turnstile/v0/api.js'):return r.fulfill(body=captcha,content_type='application/javascript')
   if not url.startswith('https://ttgtgkurnnfimdwaknsb.supabase.co/'):return r.abort()
   if q.method=='OPTIONS':return r.fulfill(status=204,headers=headers)
   body=q.post_data_json if q.method in ('POST','PUT') and q.post_data else {}
   calls.append((url,q.method,body))
   if '/auth/v1/signup?' in url or '/auth/v1/recover?' in url or '/auth/v1/resend?' in url:
    assert body['gotrue_meta_security']['captcha_token']=='fixture-only-captcha-token'
    return r.fulfill(json={},headers=headers)
   if '/auth/v1/token?' in url:
    assert body['gotrue_meta_security']['captcha_token']=='fixture-only-captcha-token'
    return r.fulfill(json={'access_token':'fixture-access','refresh_token':'fixture-refresh','expires_in':3600,'expires_at':int(datetime.now(timezone.utc).timestamp())+3600,'user':user},headers=headers)
   if url.endswith('/auth/v1/user'):return r.fulfill(json=user,headers=headers)
   if '/scope_account_access?' in url:return r.fulfill(json=[{'user_id':uid,'enabled':True}],headers=headers)
   if '/logout?' in url:return r.fulfill(status=204,headers=headers)
   if '/functions/v1/scope-studio' in url:
    assert body['action']=='list'
    return r.fulfill(json={'role':'admin','pages':[],'assets':{},'team':[]},headers=headers)
   raise AssertionError('Unexpected fixture request '+url)
  page.route('https://**/*',mock)
  page.route('**/scope-account-config.js*',lambda r:r.fulfill(body=cfg,content_type='application/javascript'))
  page.goto(base+'/scope-account.html',wait_until='domcontentloaded')
  page.get_by_role('button',name='Create account',exact=True).click()
  form=page.locator('#public-signup');form.get_by_label('Display name').fill('John')
  form.get_by_label('Registration email').fill('mock@example.test')
  form.get_by_label('Choose a password').fill('fixture-password-123');form.get_by_label('Confirm password').fill('fixture-password-123')
  form.get_by_role('button',name='Send verification email').click()
  expect(page.locator('#public-auth-status')).to_contain_text('Complete the security check')
  assert not calls
  form.get_by_role('button',name='Complete simulated security check').click()
  form.get_by_role('button',name='Send verification email').click()
  expect(page.locator('#public-auth-status')).to_contain_text('verification email will arrive')
  assert calls[-1][2]['data']=={'display_name':'John'}
  assert form.get_by_label('Choose a password').input_value()==''
  assert page.evaluate("JSON.parse(localStorage.getItem('scopeAccountProfileV1'))")=='John'
  page.get_by_role('button',name='Forgot password?',exact=True).click()
  form=page.locator('#public-recover');form.get_by_label('Recovery email').fill('mock@example.test');form.get_by_role('button',name='Complete simulated security check').click();form.get_by_role('button',name='Request password reset').click()
  expect(page.locator('#public-auth-status')).to_contain_text('If an account exists')
  page.get_by_role('button',name='Resend confirmation',exact=True).click()
  form=page.locator('#public-resend');form.get_by_label('Verification email').fill('mock@example.test');form.get_by_role('button',name='Complete simulated security check').click();form.get_by_role('button',name='Resend email').click()
  expect(page.locator('#public-auth-status')).to_contain_text('If verification is pending')
  page.goto(base+'/scope-account-setup.html#access_token=aaa.bbb.ccc&expires_in=1800&type=signup&refresh_token=never-store')
  expect(page.locator('#setup-heading')).to_contain_text('Email verified')
  assert not page.locator('#setup-form').is_visible() and page.url==base+'/scope-account-setup.html'
  assert not any(method=='PUT' for url,method,body in calls)
  page.goto(base+'/scope-account.html')
  login=page.locator('#account-form');login.get_by_label('Email',exact=True).fill('mock@example.test');login.get_by_label('Password',exact=True).fill('fixture-password-123')
  login.get_by_role('button',name='Complete simulated security check').click();login.get_by_role('button',name='Sign in',exact=True).click()
  expect(page.locator('#account-heading')).to_have_text('Welcome, John')
  assert page.evaluate('document.documentElement.scrollWidth<=innerWidth+1'),width
  assert page.evaluate("!JSON.stringify(sessionStorage).includes('fixture-refresh')&&!JSON.stringify(localStorage).includes('fixture-password-123')")
  page.get_by_role('button',name='Sign out',exact=True).click()
  page.goto(base+'/admin.html')
  page.locator('#email').fill('mock@example.test');page.locator('#pw').fill('fixture-password-123');page.locator('#staff-login-captcha').get_by_role('button',name='Complete simulated security check').click()
  page.locator('#login').click();expect(page.locator('#who')).to_have_text('Administrator')
  page.locator('#tab4').click();page.locator('#oldPw').fill('fixture-password-123');page.locator('#newPw').fill('new-fixture-password');page.locator('#newConfirm').fill('new-fixture-password');page.locator('#staff-reauth-captcha').get_by_role('button',name='Complete simulated security check').click();page.locator('#changePw').click()
  expect(page.locator('#msg')).to_have_text('Password changed.')
  assert any(method=='PUT' for url,method,body in calls)
  ctx.close()
 browser.close()
server.shutdown()
print('PASS: public signup/recovery/resend/verification/sign-in and staff login + password reauthentication with isolated CAPTCHA and Auth at 390/1440')
