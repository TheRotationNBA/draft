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
  p.goto(base+'/scope-scorebook.html?tool=basketball');p.get_by_role('heading',name='Basketball Scorebook editor').wait_for()
  p.get_by_label('Team 1 alias').fill('Sample Comets');p.get_by_label('Team 1 player 1 alias').fill('Sample A');p.get_by_label('Event type').select_option('3 made');p.get_by_role('button',name='Add event',exact=True).click()
  p.get_by_label('Event type').select_option('2 made');p.get_by_role('button',name='Add event',exact=True).click()
  assert p.locator('.score b').first.inner_text()=='5';p.get_by_label('Event type').select_option('Assist');p.get_by_label('Event player').select_option('1');p.get_by_role('button',name='Add event',exact=True).click();p.get_by_role('button',name='Remove event 3',exact=True).click()
  with p.expect_download() as d:p.get_by_role('button',name='Download text').click()
  assert 'Sample Comets 5 – 0 Meteors' in Path(d.value.path()).read_text()
  p.get_by_role('button',name='Football Stat Log',exact=True).click();p.get_by_label('Event type').select_option('Complete pass');p.get_by_label('Recorded yards').fill('22');p.get_by_label('Receiver (optional)').select_option('1');p.get_by_role('button',name='Add event',exact=True).click()
  assert p.locator('.score b').first.inner_text()=='0';p.get_by_label('Event type').select_option('Touchdown');p.get_by_label('Event player').select_option('1');p.get_by_role('button',name='Add event',exact=True).click();assert p.locator('.score b').first.inner_text()=='6'
  with p.expect_download() as d:p.get_by_role('button',name='Download text').click()
  assert '"passyd":22' in Path(d.value.path()).read_text() and '"recyd":22' in Path(d.value.path()).read_text()
  p.get_by_role('button',name='Scouting Rubric',exact=True).click();p.get_by_label('Criterion 1 rating').select_option('5');p.get_by_label('Criterion 1 evidence').fill('Fictional example: made a quick decision.');assert p.get_by_text('Weighted exercise result: 3.75 / 5').is_visible()
  p.get_by_role('button',name='Recap Builder',exact=True).click();p.get_by_label('Recap headline').fill('Fictional game recap');p.get_by_label('Writer observations').fill('Sample note');assert 'Sample Comets 5 – 0 Meteors' in p.locator('.sheet').inner_text();p.get_by_label('Scorebook source').select_option('football');assert 'Comets 6 – 0 Meteors' in p.locator('.sheet').inner_text()
  with p.expect_download() as d:p.get_by_role('button',name='Download text').click()
  assert 'Observations (writer notes): Sample note' in Path(d.value.path()).read_text()
  p.get_by_role('button',name='Officiating Call Log',exact=True).click();p.get_by_label('Clock (MM:SS)').fill('7:30');p.get_by_label('Observed call').fill('Fictional boundary call');p.get_by_role('button',name='Record call').click();p.get_by_label('Call 1 review status').select_option('Corrected');p.get_by_label('Call 1 review notes').fill('Reviewed sample sequence')
  with p.expect_download() as d:p.get_by_role('button',name='Download text').click()
  assert 'Corrected · Reviewed sample sequence' in Path(d.value.path()).read_text()
  p.reload();assert p.get_by_label('Call 1 review notes').input_value()=='Reviewed sample sequence'
  p.get_by_role('button',name='Basketball Scorebook',exact=True).click();assert p.locator('.score b').first.inner_text()=='5'
  assert not errs,errs;assert p.evaluate('document.documentElement.scrollWidth<=innerWidth')
  p.screenshot(path=str(root.parent/f'scorebook-{w}.png'),full_page=True);p.close();print('PASS',w)
 b.close()
server.shutdown()
