"""Account gate and responsive local portal; no live authentication or remote writes."""
import functools,http.server,threading
from pathlib import Path
from playwright.sync_api import sync_playwright
ROOT=Path(__file__).resolve().parent.parent
class Quiet(http.server.SimpleHTTPRequestHandler):
 def log_message(self,*args):pass
server=http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(Quiet,directory=str(ROOT)))
threading.Thread(target=server.serve_forever,daemon=True).start()
base=f'http://127.0.0.1:{server.server_port}'
with sync_playwright() as p:
 browser=p.chromium.launch()
 page=browser.new_page(viewport={'width':390,'height':844});remote=[]
 page.route('https://**/*',lambda route:(remote.append(route.request.url),route.abort()))
 page.route('**/scope-account-config.js*',lambda r:r.fulfill(content_type='application/javascript',body="window.ScopeAccountConfig=Object.freeze({enabled:false,fanCompetitionEnabled:false,url:'https://fixture.supabase.co',publishableKey:'sb_publishable_fixture'});"))
 page.goto(base+'/scope-account.html',wait_until='domcontentloaded')
 page.get_by_text('Account sign-in is not active yet.',exact=False).wait_for()
 assert not page.locator('#account-login').is_visible()
 assert not page.locator('#account-cloud').is_visible()
 page.get_by_label('Private display name').fill('Fixture nickname')
 page.get_by_role('button',name='Save nickname on this device').click()
 assert page.evaluate("JSON.parse(localStorage.getItem('scopeAccountProfileV1'))")=='Fixture nickname'
 for width in [320,390,1440]:
  page.set_viewport_size({'width':width,'height':844})
  assert page.evaluate('document.documentElement.scrollWidth<=innerWidth+1'),width
  assert page.get_by_role('link',name='Encrypted HQ sync').is_visible()
  assert page.get_by_role('link',name='Encrypted Universe saves').is_visible()
 page.reload(wait_until='domcontentloaded')
 assert page.get_by_label('Private display name').input_value()=='Fixture nickname'
 assert remote==[],remote
 browser.close()
print('PASS: gated local account portal; responsive; no auth requests')

# Enabled synthetic transaction UI: intercept every Auth and Data API request; no actual Auth.
import json
fixture_id='11111111-1111-4111-8111-111111111111'
with sync_playwright() as p:
 browser=p.chromium.launch()
 page=browser.new_page(viewport={'width':390,'height':844})
 cloud={'row':None};calls=[]
 headers={'access-control-allow-origin':'*','access-control-allow-headers':'*','access-control-allow-methods':'GET,POST,PATCH,OPTIONS'}
 page.route('**/scope-account-config.js*',lambda r:r.fulfill(content_type='application/javascript',body="window.ScopeAccountConfig=Object.freeze({enabled:true,fanCompetitionEnabled:false,url:'https://fixture.supabase.co',publishableKey:'sb_publishable_fixture'});"))
 def fixture(route):
  url,method=route.request.url,route.request.method
  if not url.startswith('https://fixture.supabase.co/'):return route.abort()
  if method=='OPTIONS':return route.fulfill(status=204,headers=headers)
  calls.append((url,method))
  if '/token?' in url:return route.fulfill(json={'access_token':'fixture-only-access','refresh_token':'never-cache-refresh','expires_in':3600},headers=headers)
  if url.endswith('/auth/v1/user'):return route.fulfill(json={'id':fixture_id,'is_anonymous':False,'email_confirmed_at':'2026-01-01'},headers=headers)
  if '/scope_account_access?' in url:return route.fulfill(json=[{'user_id':fixture_id,'enabled':True}],headers=headers)
  if '/scope_account_state' in url:
   row=cloud['row']
   if method=='GET':return route.fulfill(json=[row] if row else [],headers=headers)
   body=route.request.post_data_json
   if method=='POST':
    assert row is None
    cloud['row']=body
   elif method=='PATCH':
    if not url.endswith('revision=eq.'+str(row['revision'])):return route.fulfill(json=[],headers=headers)
    cloud['row']={**row,**body}
   return route.fulfill(json=[cloud['row']],headers=headers)
  if '/logout?' in url:return route.fulfill(status=204,headers=headers)
  raise AssertionError('Unexpected fixture request '+url)
 page.route('https://**/*',fixture)
 page.goto(base+'/scope-account.html',wait_until='domcontentloaded')
 page.get_by_role('heading',name='Sign in to your approved account').wait_for()
 page.get_by_label('Email',exact=True).fill('fixture@example.test')
 page.get_by_label('Password',exact=True).fill('fixture-only-password')
 page.get_by_role('button',name='Sign in',exact=True).click()
 page.get_by_text('Approved account signed in.',exact=False).wait_for()
 assert page.locator('#account-form input[name=password]').input_value()==''
 assert page.evaluate("!JSON.stringify(sessionStorage).includes('never-cache-refresh')&&!JSON.stringify(sessionStorage).includes('fixture-only-password')")
 page.get_by_role('button',name='Read cloud preview').click()
 page.get_by_text('No cloud preferences yet.',exact=False).wait_for()
 page.get_by_role('button',name='Keep this device').click()
 page.get_by_role('button',name='Save reviewed device preferences to cloud').click()
 page.get_by_text('Cloud revision 1 saved.',exact=True).wait_for()
 # Another synthetic device advances the cloud revision.
 cloud['row']['revision']=2
 cloud['row']['payload']['profile']='Remote nickname'
 page.get_by_role('button',name='Save reviewed device preferences to cloud').click()
 page.get_by_text('Cloud save not confirmed.',exact=False).wait_for()
 page.get_by_role('heading',name='Cloud revision 2').wait_for()
 page.evaluate("localStorage.setItem('scopeAccountProfileV1',JSON.stringify('New local'))")
 page.get_by_role('button',name='Restore cloud to this device').click()
 page.get_by_text('This device changed after preview.',exact=False).wait_for()
 assert page.evaluate("JSON.parse(localStorage.getItem('scopeAccountProfileV1'))")=='New local'
 page.get_by_role('button',name='Restore cloud to this device').click()
 page.get_by_text('Device preferences updated.',exact=False).wait_for()
 assert page.evaluate("JSON.parse(localStorage.getItem('scopeAccountProfileV1'))")=='Remote nickname'
 assert cloud['row']['revision']==2
 page.get_by_role('button',name='Sign out').click()
 page.get_by_text('Signed out.',exact=False).wait_for()
 assert page.evaluate("sessionStorage.getItem('scopeAccountAccessV1')===null")
 assert not any('/signup' in u or '/recover' in u or '/invite' in u for u,m in calls)
 browser.close()
server.shutdown()
print('PASS: fully intercepted account login, read/CAS, stale preview, explicit restore and signout')
