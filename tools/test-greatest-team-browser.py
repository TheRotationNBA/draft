"""Exercise the actual Playbook entry point on phone and desktop, with no writes to remote services."""
import functools, http.server, threading
from pathlib import Path
from playwright.sync_api import sync_playwright, expect
ROOT=Path(__file__).resolve().parents[1]
class Quiet(http.server.SimpleHTTPRequestHandler):
 def log_message(self,*args): pass
server=http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(Quiet,directory=str(ROOT)))
threading.Thread(target=server.serve_forever,daemon=True).start()
url=f'http://127.0.0.1:{server.server_port}/playbook.html?view=Greatest%20Team%20Ever'
with sync_playwright() as pw:
 browser=pw.chromium.launch()
 for width in [320,390,1440]:
  context=browser.new_context(viewport={'width':width,'height':844},service_workers='block')
  page=context.new_page();page.set_default_timeout(12000)
  page.route('https://**/*',lambda route:route.abort())
  errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
  page.goto(url,wait_until='domcontentloaded')
  workspace=page.locator('#workspace')
  available=workspace.locator('article.card').filter(has=page.get_by_role('heading',name='Available legends',exact=True))
  selected=workspace.locator('article.card').filter(has=page.get_by_role('heading',name='Your team',exact=True))
  roster=lambda:available.locator('.listrow b').all_text_contents()
  pick=workspace.get_by_role('button',name='Randomize group',exact=True)
  pick.wait_for(state='visible')
  expect(available.locator('.listrow')).to_have_count(14)
  first=set(roster())
  available.get_by_role('button',name='Add',exact=True).first.click()
  expect(selected.locator('.listrow')).to_have_count(1)
  name=selected.locator('.listrow b').inner_text()
  credits=workspace.locator('.fact').filter(has_text='Credits left').locator('strong').inner_text()
  pick.click()
  assert set(roster())!=first
  assert selected.locator('.listrow b').inner_text()==name
  assert workspace.locator('.fact').filter(has_text='Credits left').locator('strong').inner_text()==credits
  workspace.get_by_role('button',name='Today’s daily group',exact=True).click()
  assert selected.locator('.listrow b').inner_text()==name
  workspace.locator('label').filter(has_text='Sport').locator('select').select_option('NFL')
  expect(available.locator('.listrow')).to_have_count(22)
  expect(selected.locator('.listrow')).to_have_count(0)
  initial=set(roster())
  pick.click()
  assert set(roster())!=initial
  assert page.evaluate('document.documentElement.scrollWidth<=innerWidth+1'),width
  page.goto(f'http://127.0.0.1:{server.server_port}/playbook.html?view=%2415%20Dream%20Team',wait_until='domcontentloaded')
  expect(page.locator('#workspace').get_by_role('heading',name='$15 Dream Team',exact=True)).to_be_visible()
  assert not page.get_by_role('button',name='Randomize group',exact=True).count()
  assert not errors,errors
  context.close()
 browser.close()
server.shutdown()
print('PASS Greatest Team Ever actual entry: rotating pool, selection and credit persistence, NFL and $15 unaffected; 320/390/1440 widths')
