"""Combined community release smoke test on a local site; no real account or delivery."""
import functools,http.server,threading
from pathlib import Path
from playwright.sync_api import sync_playwright,expect
ROOT=Path(__file__).resolve().parent.parent
class Quiet(http.server.SimpleHTTPRequestHandler):
 def log_message(self,*args):pass
server=http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(Quiet,directory=str(ROOT)))
threading.Thread(target=server.serve_forever,daemon=True).start()
base=f'http://127.0.0.1:{server.server_port}'
with sync_playwright() as pw:
 browser=pw.chromium.launch()
 ctx=browser.new_context(viewport={'width':390,'height':844},service_workers='block')
 page=ctx.new_page();page.set_default_timeout(15000)
 network=[]
 def stub(route):
  network.append(route.request.url)
  route.fulfill(json={'events':[]} if 'scoreboard' in route.request.url else {},headers={'access-control-allow-origin':'*'})
 page.route('https://**/*',stub)
 page.goto(base+'/football.html#home',wait_until='domcontentloaded')
 personal=page.get_by_role('region',name='Personalized homepage')
 personal.wait_for()
 select=personal.get_by_label('Choose a favorite team')
 select.wait_for()
 assert select.locator('option').count()==62
 select.select_option('NFL:DAL')
 personal.get_by_role('button',name='Follow team',exact=True).click()
 personal.get_by_role('button',name='Remove Dallas Cowboys from favorites').wait_for()
 assert page.evaluate("JSON.parse(localStorage.getItem('scopeSportsPrefs')).teams.includes('NFL:DAL')")
 page.reload(wait_until='domcontentloaded')
 page.get_by_role('button',name='Remove Dallas Cowboys from favorites').wait_for()
 page.locator('#scope-start-invite').get_by_role('button',name='Dismiss').click()
 assert page.locator('#scope-start-invite.compact').count()==1
 assert page.locator('#scope-start-invite').get_attribute('class').endswith('compact')
 page.reload(wait_until='domcontentloaded')
 assert not page.locator('#scope-start-invite button').is_visible()
 page.locator('.scope-next-bar').get_by_role('button',name='More',exact=True).click()
 more=page.locator('.scope-next-dialog')
 for label in ['My Full Scope Account','Verified Fan Competition','Notification Center','Nick’s Editorial Hub','Start Here']:
  more.get_by_role('link',name=label,exact=True).wait_for()
 more.get_by_role('button',name='Close',exact=True).click()
 for url in ['start-here.html','scope-editorial-growth.html','scope-account.html','scope-notifications.html','scope-fan-competition.html']:
  page.goto(base+'/'+url,wait_until='domcontentloaded')
  assert page.locator('h1').count()==1,url
  for width in [320,390,1440]:
   page.set_viewport_size({'width':width,'height':844})
   assert page.evaluate('document.documentElement.scrollWidth<=innerWidth+1'),url
  if url=='scope-notifications.html':
   assert page.locator('#ns-topics input:checked').count()==0
   expect(page.locator('#ns-count')).to_have_text('0 unread')
   page.locator('#ns-topics input').first.check()
   page.get_by_role('button',name='Save settings and check alerts').click()
   assert page.evaluate("JSON.parse(localStorage.getItem('scopeNotificationPrefsV1')).topics.injury") is True
   page.once('dialog',lambda d:d.accept())
   page.get_by_role('button',name='Turn off all alerts & clear inbox').click()
   assert page.locator('#ns-topics input:checked').count()==0
   assert page.evaluate("Object.values(JSON.parse(localStorage.getItem('scopeNotificationPrefsV1')).topics).every(x=>!x)")
  if url=='scope-account.html':
   page.get_by_role('heading',name='Sign in to your approved account').wait_for()
   assert page.locator('#account-login').is_visible()
   assert page.locator('#account-login').get_by_text('No public registration',exact=False).is_visible()
   assert not page.locator('#account-cloud').is_visible()
   assert page.locator('meta[name=robots]').get_attribute('content')=='noindex,nofollow'
 assert not any('/auth/v1/token' in u or '/scope_fan_competition_v1' in u for u in network)
 ctx.close();browser.close()
server.shutdown()
print('PASS: personalized follow persistence, welcome guide dismissal, integrated discovery, new pages on mobile/desktop, notification opt-in and account gate')
