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
  p=b.new_page(viewport={'width':w,'height':850},accept_downloads=True);errs=[];p.on('pageerror',lambda e:errs.append(str(e)));p.route('https://**/*',lambda r:r.abort());p.goto(base+'/scope-access-lab.html?tool=contrast')
  p.get_by_label('Foreground color').fill('#777777');p.get_by_label('Background color').fill('#ffffff');assert p.get_by_text('Contrast 4.478:1').is_visible();assert p.get_by_text('AA normal 4.5:1: below threshold',exact=False).is_visible()
  p.get_by_label('Foreground color').fill('#000000');assert p.get_by_text('Contrast 21.000:1').is_visible()
  with p.expect_download() as d:p.get_by_role('button',name='Download text').click()
  assert 'Ratio 21.000:1' in Path(d.value.path()).read_text()
  p.get_by_role('button',name='Chart Palette',exact=True).click();p.get_by_label('Category 1 pattern').select_option('solid');p.get_by_label('Category 2 pattern').select_option('solid');p.get_by_role('button',name='Direct data labels').click();assert p.get_by_text('same pattern setting',exact=False).first.is_visible()
  p.get_by_role('button',name='Grayscale preview').click();assert p.locator('.preview svg pattern').count()==3
  with p.expect_download() as d:p.get_by_role('button',name='Download chart SVG').click()
  assert '<pattern id="p0"' in Path(d.value.path()).read_text()
  p.get_by_role('button',name='Alt Text Drafts',exact=True).click();p.get_by_label('Draft B').fill('Open fictional schedule');assert p.get_by_role('img',name='Open fictional schedule',exact=True).is_visible();p.get_by_label('Image purpose').select_option('functional');assert p.get_by_role('button',name='Open fictional schedule',exact=True).is_visible();p.get_by_label('Image purpose').select_option('decorative');assert p.get_by_role('img',name='Open fictional schedule',exact=True).count()==0
  with p.expect_download() as d:p.get_by_role('button',name='Download text').click()
  assert 'Purpose: decorative' in Path(d.value.path()).read_text()
  p.get_by_role('button',name='Keyboard Focus Order',exact=True).click();p.get_by_role('button',name='Control 2 enabled').click();p.get_by_role('button',name='Move 4 up').click();p.get_by_role('button',name='Start keyboard test').click();assert p.evaluate('document.activeElement.textContent')=='Search';p.keyboard.press('Tab');assert p.evaluate('document.activeElement.textContent')=='Save';p.keyboard.press('Tab');assert p.evaluate('document.activeElement.textContent')=='Results';p.keyboard.press('Tab');assert p.evaluate('document.activeElement.dataset.preview') is None;p.keyboard.press('Shift+Tab');assert p.evaluate('document.activeElement.textContent')=='Results'
  with p.expect_download() as d:p.get_by_role('button',name='Download text').click()
  assert '2. Save' in Path(d.value.path()).read_text() and 'Disabled: Filters' in Path(d.value.path()).read_text()
  p.reload();assert p.get_by_text('Enabled order: Search → Save → Results').is_visible();p.get_by_role('button',name='Text Contrast',exact=True).click();assert p.get_by_text('Contrast 21.000:1').is_visible()
  assert not errs,errs;assert p.evaluate('document.documentElement.scrollWidth<=innerWidth')
  p.screenshot(path=str(root.parent/f'access-lab-{w}.png'),full_page=True);p.close();print('PASS',w)
 b.close()
server.shutdown()
