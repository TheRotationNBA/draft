from playwright.sync_api import sync_playwright
from http.server import SimpleHTTPRequestHandler,ThreadingHTTPServer
from pathlib import Path
import threading,functools,os
root=Path(__file__).resolve().parents[1]
class Quiet(SimpleHTTPRequestHandler):
 def log_message(self,*args):pass
server=ThreadingHTTPServer(('127.0.0.1',0),functools.partial(Quiet,directory=str(root)))
threading.Thread(target=server.serve_forever,daemon=True).start();base=f'http://127.0.0.1:{server.server_port}'
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH','/tmp/chromium'),args=['--no-sandbox'])
 for w in (390,1440):
  p=b.new_page(viewport={'width':w,'height':850});errors=[];p.on('pageerror',lambda e:errors.append(str(e)));p.route('https://**/*',lambda r:r.abort())
  p.goto(base+'/scope-tactics.html?tool=screen');p.get_by_role('heading',name='Before screen · 1/4').wait_for()
  for i in range(3):p.get_by_role('button',name='Next step',exact=True).click()
  assert p.get_by_role('heading',name='Recovery / exchange · 4/4').is_visible()
  paths=[]
  for c in ['Drop','Switch','Hedge & recover']:
   p.get_by_role('button',name=c,exact=True).click();paths.append(p.locator('.diagram svg').inner_html())
  assert len(set(paths))==3
  p.get_by_role('button',name='Off-Ball Spacing',exact=True).click();p.get_by_role('button',name='Staggered cut').click();p.get_by_role('button',name='Hold position').click();assert p.get_by_text('Clear in this model',exact=True).is_visible()
  p.get_by_role('button',name='Shift to help').click();assert p.get_by_text('Obstructed in this model',exact=True).is_visible()
  p.get_by_role('button',name='Route vs Zone',exact=True).click()
  for i in range(3):p.get_by_role('button',name='Next step',exact=True).click()
  assert p.get_by_text('Between / outside modeled zones',exact=True).is_visible();p.get_by_role('button',name='Cover 3',exact=True).click();assert p.get_by_text('Inside modeled zone',exact=True).is_visible();p.get_by_role('button',name='Right',exact=True).click();assert p.get_by_text('Inside modeled zone',exact=True).is_visible()
  p.get_by_role('button',name='Man Assignments',exact=True).click()
  for r,d in [('X','CB1'),('Z','CB1'),('Slot','NB'),('TE','S1'),('RB','LB1')]:p.get_by_label('Defender for '+r,exact=True).select_option(d)
  assert p.get_by_text('Assignments need attention').is_visible();assert p.get_by_text('Defender selected more than once').count()==2
  p.get_by_label('Defender for Z',exact=True).select_option('CB2');assert p.get_by_text('All five distinctly assigned').is_visible()
  p.reload();assert p.get_by_text('All five distinctly assigned').is_visible();p.get_by_role('button',name='Clear assignments').click();assert p.get_by_text('Assignments need attention').is_visible()
  p.get_by_role('button',name='Pick-and-Roll',exact=True).click();assert p.get_by_role('heading',name='Recovery / exchange · 4/4').is_visible()
  assert not errors,errors;assert p.evaluate('document.documentElement.scrollWidth<=innerWidth')
  p.screenshot(path=str(root.parent/f'tactics-{w}.png'),full_page=True);p.close();print('PASS',w)
 b.close()
server.shutdown()
