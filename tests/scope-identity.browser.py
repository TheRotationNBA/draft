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
 for width in (390,1440):
  p=b.new_page(viewport={'width':width,'height':850},accept_downloads=True)
  errors=[];p.on('pageerror',lambda e:errors.append(str(e)));p.route('https://**/*',lambda r:r.abort())
  p.goto(base+'/scope-identity.html?tool=badge');p.get_by_role('heading',name='Team Badge').wait_for()
  assert p.evaluate('document.documentElement.scrollWidth<=innerWidth')
  p.get_by_label('Fictional team name').fill('Night <Owls>');p.get_by_label('Badge shape').select_option('diamond');p.get_by_label('Original emblem').select_option('orbit');p.get_by_role('button',name='Palette 2').click()
  assert 'Night <Owls>' in p.locator('.preview').inner_text()
  with p.expect_download() as d:p.get_by_role('button',name='Download SVG').click()
  assert d.value.suggested_filename=='full-scope-badge.svg';assert '&lt;Owls&gt;' in Path(d.value.path()).read_text()
  p.get_by_role('button',name='Jersey Kit').click();p.get_by_label('Jersey number').fill('77');p.get_by_label('Stripe layout').select_option('diagonal');assert p.locator('.preview').inner_text().count('77')==2
  with p.expect_download() as d:p.get_by_role('button',name='Download SVG').click()
  assert 'FRONT VIEW' in Path(d.value.path()).read_text()
  p.get_by_role('button',name='Fan Sign').click();p.get_by_label('Headline').fill('LET US GO');p.get_by_label('Poster layout').select_option('spotlight')
  with p.expect_download() as d:p.get_by_role('button',name='Download SVG').click()
  assert 'LET US GO' in Path(d.value.path()).read_text()
  p.get_by_role('button',name='Friendly Bracket').click();p.get_by_label('Number of participants').select_option('4');p.get_by_label('Participant 1').fill('Aces')
  p.get_by_role('button',name='Aces',exact=True).first.click();p.get_by_role('button',name='Team Three',exact=True).first.click();p.get_by_role('button',name='Aces',exact=True).last.click()
  assert p.get_by_role('heading',name='Champion: Aces').is_visible()
  with p.expect_download() as d:p.get_by_role('button',name='Download SVG').click()
  assert 'CHAMPION' in Path(d.value.path()).read_text()
  p.reload();assert p.get_by_role('heading',name='Champion: Aces').is_visible();p.get_by_role('button',name='Team Two',exact=True).first.click();assert p.get_by_role('heading',name='Champion: Aces').count()==0
  p.get_by_role('button',name='Team Badge').click();assert p.get_by_label('Fictional team name').input_value()=='Night <Owls>'
  assert p.evaluate('document.documentElement.scrollWidth<=innerWidth');assert not errors,errors
  p.screenshot(path=str(root.parent/f'identity-{width}.png'),full_page=True);p.close();print('PASS',width)
 b.close()
server.shutdown()
