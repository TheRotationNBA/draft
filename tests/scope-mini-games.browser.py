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
 for w in [390,1440]:
  p=b.new_page(viewport={'width':w,'height':850},reduced_motion='reduce');errs=[];p.on('pageerror',lambda e:errs.append(str(e)));p.route('https://**/*',lambda r:r.abort())
  def click(n):p.get_by_role('button',name=n,exact=True).click()
  def check(txt):assert p.get_by_text(txt,exact=True).is_visible(),txt
  p.goto(base+'/scope-mini-games.html?game=basketball');p.get_by_role('heading',name='Release meter').wait_for()
  for i in range(10):click('Step marker')
  click('Release shot');check('2 points')
  click('Start motion');p.wait_for_timeout(300);click('Stop motion')
  click('Football Route Maze');click('Right')
  for v in ['Up','Up','Right','Right','Up','Right','Right','Up']:click(v)
  check('Route completed')
  click('Soccer Gate Pass');p.get_by_label('Slope',exact=True).select_option('-1');click('Pass through gates');check('3 gates hit');click('Preview next round');p.get_by_label('Slope',exact=True).select_option('1');click('Pass through gates');check('6 gates hit')
  click('Hockey Bank Shot');click('Send puck');check('1 bank hits')
  click('Volleyball Open Zone');click('Zone 2 · open');check('1 open placements')
  click('Baseball Advance or Hold');click('Advance');click('Hold');check('2 correct calls')
  click('Tennis Rally Budget')
  for n in ['cross · cost 2 · pressure 2','reset · restore 2 · pressure 0','line · cost 3 · pressure 3','lob · cost 1 · pressure 1','cross · cost 2 · pressure 2']:click(n)
  check('5 successful returns')
  click('Bowling Pin Puzzle');click('Roll ball');p.get_by_label('Hook direction').select_option('1');click('Roll ball');assert p.locator('.pin.fallen').count()>1
  click('Curling Stone Placement');p.get_by_label('Weight').select_option('4');click('Release stone');check('3 placement points')
  click('Relay Baton Handoff');click('Move outgoing 1');click('Move outgoing 1');click('Attempt handoff');check('Handoff complete')
  p.reload();assert p.get_by_text('Personal best: 1 · saved on this device only.').is_visible()
  click('Formation Logic Puzzle')
  for i in range(1,6):p.get_by_label('Formation slot '+str(i)).select_option('Q')
  click('Check formation');check('Review the clues')
  for i,v in enumerate(['Q','T','C','R','W'],1):p.get_by_label('Formation slot '+str(i)).select_option(v)
  click('Check formation');check('Formation solved')
  p.reload();assert p.get_by_text('Personal best: 1 · saved on this device only.').is_visible()
  assert not errs,errs;assert p.evaluate('document.documentElement.scrollWidth<=innerWidth')
  p.screenshot(path=str(root.parent/f'mini-games-{w}.png'),full_page=True);p.close();print('PASS',w)
 b.close()
server.shutdown()
