"""Actual admin browser entry fixture with synthetic CAPTCHA/Auth/aggregate responses only."""
import functools,http.server,threading,json,time,re
from pathlib import Path
from playwright.sync_api import sync_playwright
ROOT=Path(__file__).resolve().parent.parent
class Quiet(http.server.SimpleHTTPRequestHandler):
 def log_message(self,*args): pass
server=http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(Quiet,directory=str(ROOT)))
threading.Thread(target=server.serve_forever,daemon=True).start()
base=f'http://127.0.0.1:{server.server_port}'
fixture=json.loads("{\"schema\":1,\"generated_at\":\"2027-01-01T12:00:00.000Z\",\"period\":{\"from\":\"2026-12-03\",\"to\":\"2027-01-01\",\"timezone\":\"America/New_York\",\"today_partial\":true},\"accounts\":{\"verified_enrolled_total\":1,\"verified_enrolled_created\":1,\"confirmed_nonstaff_auth_total\":2,\"confirmed_nonstaff_auth_created\":1},\"site\":{\"recorded_days\":2,\"reported_browser_days\":7,\"reported_drafts\":3,\"reported_trades\":3,\"days\":[{\"day\":\"2026-12-03\",\"browser_days\":4,\"drafts\":1,\"trades\":2},{\"day\":\"2027-01-01\",\"browser_days\":3,\"drafts\":2,\"trades\":1}]},\"features\":{\"records\":4,\"observed_codes\":2,\"repeat_codes\":1,\"recorded_days\":2,\"rows\":[{\"feature\":\"Competition Center\",\"browser_days\":2,\"browser_codes\":1},{\"feature\":\"Daily Challenge\",\"browser_days\":2,\"browser_codes\":2}]},\"engagement\":{\"ranked_entries\":1,\"game_choices\":1,\"weekly_entries\":1},\"publisher\":{\"snapshot_count\":0,\"latest\":null}}")
with sync_playwright() as p:
 browser=p.chromium.launch();ctx=browser.new_context(viewport={'width':1440,'height':900},accept_downloads=True)
 page=ctx.new_page();calls=[];available=True;staff=True
 # This is only a synthetic widget callback, not a live CAPTCHA or bypass.
 page.route('**/scope-account-config.js*',lambda r:r.fulfill(content_type='application/javascript',body="window.ScopeAccountConfig={turnstileSiteKey:'fixture-site-key-123456789'};"))
 page.add_init_script("""window.turnstile={render(container,options){options.callback('fixture-captcha-token');return 'fixture-widget'},reset(){},remove(){},isExpired(){return false}}""")
 headers={'access-control-allow-origin':'*','access-control-allow-headers':'*','access-control-allow-methods':'POST,GET,OPTIONS'}
 def mock(route):
  nonlocal_placeholder=None
  url,method=route.request.url,route.request.method
  if not url.startswith('https://ttgtgkurnnfimdwaknsb.supabase.co/'):return route.abort()
  if method=='OPTIONS':return route.fulfill(status=204,headers=headers)
  body=route.request.post_data_json if method=='POST' else {};calls.append((url,body))
  if 'auth/v1/token?grant_type=password' in url:
   assert body['gotrue_meta_security']['captcha_token']=='fixture-captcha-token'
   return route.fulfill(json={'access_token':'fixture-access-token','refresh_token':'fixture-refresh-token','expires_at':int(time.time())+3600,'user':{'email':'fixture@example.test'}},headers=headers)
  if '/auth/v1/logout' in url:return route.fulfill(status=204,headers=headers)
  if '/functions/v1/scope-studio' in url:
   if not staff:return route.fulfill(status=403,json={'error':'No staff access.'},headers=headers)
   assert body['action']=='list';return route.fulfill(json={'role':'admin','pages':[],'team':[],'assets':{}},headers=headers)
  if '/functions/v1/scope-launch-analytics' in url:
   assert body=={'action':'summary'}
   assert route.request.headers.get('authorization')=='Bearer fixture-access-token'
   if not available:return route.fulfill(status=503,json={'error':'Unavailable'},headers=headers)
   return route.fulfill(json={**fixture,'email':'private@example.test','actor':'private-code'},headers=headers)
  raise AssertionError('Unexpected fixture request '+url)
 page.route('https://**/*',mock)
 page.goto(base+'/admin.html',wait_until='domcontentloaded')
 page.get_by_label('Email',exact=True).fill('fixture@example.test');page.get_by_label('Password',exact=True).fill('fixture-password')
 page.get_by_role('button',name='Sign in',exact=False).click()
 page.get_by_role('button',name='Launch metrics',exact=True).wait_for()
 page.get_by_role('button',name='Launch metrics',exact=True).click()
 page.get_by_role('heading',name='Verified accounts').wait_for()
 assert page.get_by_role('heading',name='Site-wide returning visitors').is_visible()
 assert page.locator('#content').get_by_text('Not measured',exact=True).count()>=1
 assert page.locator('#content').get_by_text('Not recorded',exact=True).count()==1
 assert 'private@example.test' not in page.locator('#content').inner_text() and 'private-code' not in page.locator('#content').inner_text()
 for width in [320,390,1440]:
  page.set_viewport_size({'width':width,'height':844})
  assert page.evaluate('document.documentElement.scrollWidth<=innerWidth+1'),width
  assert page.get_by_role('button',name='Download aggregate CSV').is_visible()
 with page.expect_download() as dl:page.get_by_role('button',name='Download aggregate CSV').click()
 csv=Path(dl.value.path()).read_text();assert 'Site-wide returning visitors' in csv and 'Not measured' in csv and 'private@example' not in csv
 available=False
 page.get_by_role('button',name='Refresh aggregate metrics').click()
 page.get_by_text('Launch metrics are unavailable',exact=False).wait_for()
 assert page.get_by_role('heading',name='Verified accounts').count()==0
 assert page.get_by_role('button',name='Retry aggregate metrics').is_visible()
 # Existing Access page still renders password reauthentication controls unchanged.
 page.get_by_role('button',name='Access',exact=True).click()
 page.get_by_role('heading',name='Change your password').wait_for()
 assert page.locator('#staff-reauth-captcha').count()==1
 # Sign out existing staff session; a denied ordinary Auth login must never show dashboard.
 page.get_by_role('button',name='Sign out').click();page.locator('#gate').wait_for(state='visible')
 staff=False;page.get_by_label('Email',exact=True).fill('fixture@example.test');page.get_by_label('Password',exact=True).fill('fixture-password')
 page.get_by_role('button',name='Sign in',exact=False).click();page.get_by_text('No staff access.',exact=True).wait_for()
 assert page.get_by_role('button',name='Launch metrics',exact=True).count()==0
 assert not page.locator('#desk').is_visible()
 ctx.close();browser.close()
server.shutdown()
print('PASS: staff admin entry, CAPTCHA fixture, aggregate dashboard, mobile, CSV, unavailable state, existing reauthentication and denied ordinary auth')
