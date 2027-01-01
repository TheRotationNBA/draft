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
 b=pw.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH') or None,args=['--no-sandbox'])
 for w in [390,1440]:
  p=b.new_page(viewport={'width':w,'height':850},reduced_motion='reduce');errs=[];p.on('pageerror',lambda e:errs.append(str(e)));p.route('https://**/*',lambda r:r.abort())
  def click(n):p.get_by_role('button',name=n,exact=True).click()
  def check(txt):assert p.get_by_text(txt,exact=True).is_visible(),txt
  p.goto(base+'/scope-mini-games.html?game=basketball');p.get_by_role('heading',name='Release meter').wait_for()
  for i in range(10):click('Step marker')
  click('Release shot');check('2 points')
  click('Start motion');p.wait_for_timeout(300);click('Stop motion')
  assert p.locator('#mini-tabs button').count()==2
  click('Formation Logic Puzzle')
  for i in range(1,6):p.get_by_label('Formation slot '+str(i)).select_option('Q')
  click('Check formation');check('Review the clues')
  for i,v in enumerate(['Q','T','C','R','W'],1):p.get_by_label('Formation slot '+str(i)).select_option(v)
  click('Check formation');check('Formation solved')
  p.reload();assert p.get_by_text('Personal best: 1 · saved on this device only.').is_visible()
  p.goto(base+'/scope-mini-games.html?game=football');assert p.get_by_role('heading',name='Release meter').is_visible();assert p.locator('#mini-tabs button').count()==2
  assert not errs,errs;assert p.evaluate('document.documentElement.scrollWidth<=innerWidth')
  p.screenshot(path=str(root.parent/f'mini-games-{w}.png'),full_page=True);p.close();print('PASS',w)
 b.close()
server.shutdown()
