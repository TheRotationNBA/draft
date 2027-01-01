"""Actual HQ welcome and existing account page, isolated browser with no live authentication."""
import functools,http.server,threading
from pathlib import Path
from playwright.sync_api import sync_playwright,expect
ROOT=Path(__file__).resolve().parent.parent
class Quiet(http.server.SimpleHTTPRequestHandler):
 def log_message(self,*args):pass
server=http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(Quiet,directory=str(ROOT)))
threading.Thread(target=server.serve_forever,daemon=True).start()
base=f'http://127.0.0.1:{server.server_port}'
with sync_playwright() as p:
 browser=p.chromium.launch()
 for width in [320,390,1440]:
  ctx=browser.new_context(viewport={'width':width,'height':844},service_workers='block')
  page=ctx.new_page();page.set_default_timeout(15000)
  page.route('https://**/*',lambda route:route.fulfill(json={'events':[]} if 'scoreboard' in route.request.url else {},headers={'access-control-allow-origin':'*'}))
  page.goto(base+'/sports-center.html?view=my',wait_until='domcontentloaded')
  heading=page.locator('.sc-hero h1')
  expect(heading).to_have_text('My Full Scope')
  expect(page.locator('#sc-welcome-top')).to_be_visible()
  assert page.evaluate("document.querySelector('#sc-welcome-top').getBoundingClientRect().bottom<=document.querySelector('.rotationDesk').getBoundingClientRect().top+2"),width
  page.get_by_role('button',name='Personalize your welcome').click()
  page.get_by_label('What should we call you?').fill('John')
  page.get_by_role('button',name='Save display name').click()
  expect(heading).to_have_text('Welcome, John')
  expect(page.locator('#sc-welcome-top .sc-top-greeting')).to_have_text('Welcome, John')
  assert page.evaluate("JSON.parse(localStorage.getItem('scopeAccountProfileV1'))")=='John'
  page.reload(wait_until='domcontentloaded')
  expect(heading).to_have_text('Welcome, John')
  assert page.locator('.sc-hero').get_by_role('link',name='Find teams',exact=True).is_visible()
  assert page.locator('.sc-hero').get_by_role('link',name='Find players',exact=True).is_visible()
  assert page.evaluate('document.documentElement.scrollWidth<=innerWidth+1'),width
  page.get_by_role('button',name='Edit display name').click()
  page.get_by_label('What should we call you?').fill('not-a-name@example.test')
  page.get_by_role('button',name='Save display name').click()
  expect(page.get_by_text('Use a name or nickname, not an email address or private information.')).to_be_visible()
  expect(heading).to_have_text('Welcome, John')
  page.get_by_label('What should we call you?').fill('')
  page.get_by_role('button',name='Save display name').click()
  expect(heading).to_have_text('My Full Scope')
  page.route('**/scope-account-config.js*',lambda r:r.fulfill(content_type='application/javascript',body="window.ScopeAccountConfig={enabled:false,fanCompetitionEnabled:false,url:'https://fixture.supabase.co',publishableKey:'sb_publishable_fixture'};"))
  page.goto(base+'/scope-account.html',wait_until='domcontentloaded')
  page.get_by_label('Private display name').fill('Taylor')
  page.get_by_role('button',name='Save nickname on this device').click()
  page.goto(base+'/sports-center.html?view=my',wait_until='domcontentloaded')
  expect(page.locator('.sc-hero h1')).to_have_text('Welcome, Taylor')
  assert page.evaluate('document.documentElement.scrollWidth<=innerWidth+1'),width
  page.goto(base+'/sports-center.html?view=teams',wait_until='domcontentloaded')
  assert not page.locator('#sc-welcome-top').is_visible()
  ctx.close()
 browser.close()
server.shutdown()
print('PASS: actual My Full Scope at 320, 390, and 1440px; editable persisted name, validation, clear, and existing account integration')
