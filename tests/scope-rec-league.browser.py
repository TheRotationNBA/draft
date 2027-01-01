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
  p=b.new_page(viewport={'width':w,'height':850},accept_downloads=True);errs=[];p.on('pageerror',lambda e:errs.append(str(e)));p.on('dialog',lambda d:d.accept());p.route('https://**/*',lambda r:r.abort())
  p.goto(base+'/scope-rec-league.html?tool=fixtures');p.get_by_role('heading',name='Fixtures & Standings editor').wait_for()
  assert p.locator('.round').count()==5 and p.get_by_text('Bye:',exact=False).count()==5
  p.get_by_label('Team 1 alias').fill('Shooting Stars')
  first=p.locator('.match input').first;first.fill('3');first.press('Tab');second=p.locator('.match input').nth(1);second.fill('1');second.press('Tab')
  assert p.get_by_text('1 played matches entered.',exact=False).is_visible()
  with p.expect_download() as d:p.get_by_role('button',name='Download plan text').click()
  assert 'Shooting Stars' in Path(d.value.path()).read_text() and '— 3–1' in Path(d.value.path()).read_text()
  p.get_by_role('button',name='Equal-Time Rotation',exact=True).click();p.get_by_label('Game minutes').select_option('31');p.get_by_role('button',name='Fill equal-minute suggestion').click();assert p.get_by_text('Equal-minute allocation',exact=True).is_visible()
  p.get_by_label('Player 1 planned minutes').select_option('0');assert p.get_by_text('Review minute allocation',exact=True).is_visible()
  p.get_by_role('button',name='Fill equal-minute suggestion').click()
  with p.expect_download() as d:p.get_by_role('button',name='Download plan text').click()
  assert '124/124' in Path(d.value.path()).read_text()
  p.get_by_role('button',name='Availability Board',exact=True).click();p.get_by_label('Member 1 alias').fill('Sample A');p.get_by_label('Member 1 date 1 status').select_option('Available');p.get_by_label('Member 2 date 1 status').select_option('Maybe');p.get_by_label('Member 1 date 2 status').select_option('Attended')
  assert p.get_by_text('Available: 1',exact=False).count()==1
  with p.expect_download() as d:p.get_by_role('button',name='Download plan text').click()
  assert 'Sample A · Available' in Path(d.value.path()).read_text()
  p.get_by_role('button',name='Practice Planner',exact=True).click();p.get_by_label('Session start time').fill('23:50');p.get_by_label('Session start time').press('Tab');p.get_by_label('Segment 1 minutes').select_option('20');p.get_by_label('Segment 2 minutes').select_option('30');p.get_by_label('Segment 3 equipment').fill('Cones, Water jug');assert p.get_by_text('55 minutes · Ends 00:45 (+1 day).',exact=False).is_visible()
  with p.expect_download() as d:p.get_by_role('button',name='Download plan text').click()
  assert 'Water jug' in Path(d.value.path()).read_text()
  p.reload();assert p.get_by_label('Segment 3 equipment').input_value()=='Cones, Water jug'
  p.get_by_role('button',name='Availability Board',exact=True).click();assert p.get_by_label('Member 1 date 1 status').input_value()=='Available'
  p.get_by_role('button',name='Fixtures & Standings',exact=True).click();assert p.get_by_label('Team 1 alias').input_value()=='Shooting Stars';assert p.get_by_text('1 played matches entered.',exact=False).is_visible()
  assert not errs,errs;assert p.evaluate('document.documentElement.scrollWidth<=innerWidth')
  p.screenshot(path=str(root.parent/f'rec-league-{w}.png'),full_page=True);p.close();print('PASS',w)
 b.close()
server.shutdown()
