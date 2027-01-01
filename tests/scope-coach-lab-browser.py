from pathlib import Path
from playwright.sync_api import sync_playwright
from http.server import SimpleHTTPRequestHandler,ThreadingHTTPServer
from threading import Thread
import functools,os
class Quiet(SimpleHTTPRequestHandler):
 def log_message(self,*a):pass
root=Path(__file__).resolve().parents[1]
s=ThreadingHTTPServer(('127.0.0.1',0),functools.partial(Quiet,directory=str(root)));Thread(target=s.serve_forever,daemon=True).start()
base=f'http://127.0.0.1:{s.server_port}/scope-coach-lab.html'
with sync_playwright() as p:
 b=p.chromium.launch(executable_path=os.getenv('CHROMIUM_PATH') or None,args=['--no-sandbox'])
 for width in [390,1440]:
  page=b.new_page(viewport={'width':width,'height':850},accept_downloads=True)
  page.goto(base)
  assert page.locator('#lab h2').inner_text()=='Play design board'
  page.locator('select').select_option('NFL');assert page.locator('.marker').count()==11
  page.get_by_role('button',name='QB',exact=True).click();page.get_by_role('button',name='Add route point').click()
  page.locator('svg.field').click(position={'x':100,'y':40});assert page.locator('polyline').count()==1
  with page.expect_download() as download:page.get_by_role('button',name='Export diagram (SVG)').click()
  assert download.value.suggested_filename.endswith('.svg')
  page.reload();assert page.locator('polyline').count()==1
  page.get_by_role('link',name='Shot map').click();page.get_by_role('button',name='Record shot in selected zone').click();page.get_by_role('button',name='Mark a miss').click();page.get_by_role('button',name='Record shot in selected zone').click();assert '1/2' in page.locator('.stats').inner_text()
  page.get_by_role('link',name='Drive tracker').click();page.get_by_label('Net yards').fill('7');page.get_by_role('button',name='Record play').click();assert 'Field position\n32' in page.locator('.stats').inner_text()
  page.get_by_role('link',name='Film notes').click();page.get_by_label('Game / clip / movie name').fill('Practice film');page.get_by_label('Timestamp').fill('03:45');page.get_by_label('Your note').fill('Watch weakside rotation.');page.get_by_role('button',name='Add note').click();assert page.get_by_text('Watch weakside rotation.').is_visible()
  assert page.evaluate('document.documentElement.scrollWidth<=innerWidth')
  page.close();print(f'{width}: all four tools, local persistence, export, no overflow PASS')
 b.close()
s.shutdown()
