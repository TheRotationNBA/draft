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
server.shutdown()
print('PASS: gated local account portal; responsive; no auth requests')
