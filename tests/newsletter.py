from playwright.sync_api import sync_playwright
import pathlib,os
with sync_playwright() as w:
 b=w.chromium.launch(executable_path=os.environ.get('CHROME_PATH'),args=['--no-sandbox'])
 for width in (1440,390,320):
  p=b.new_page(viewport={'width':width,'height':760})
  p.set_default_timeout(4000)
  p.route('https://**',lambda r:r.abort())
  p.add_init_script("const nativeTimeout=window.setTimeout;window.setTimeout=(f,t,...a)=>nativeTimeout(f,t===7000?350:t,...a)")
  url=pathlib.Path('index.html').resolve().as_uri()
  p.goto(url)
  p.locator('#scopePopup').wait_for()
  assert p.locator('.scopeCard .scopeLink').count()==2
  for a in p.locator('.scopeCard .scopeLink').all():
   assert a.get_attribute('href')=='https://thefullscope.substack.com/subscribe'
  assert p.locator('#scopeForm iframe').count()==0
  if width==1440:p.keyboard.press('Escape')
  else:p.locator('#scopeLater').click()
  assert not p.locator('#scopePopup').is_visible()
  p.reload();p.wait_for_timeout(550)
  assert not p.locator('#scopePopup').is_visible()
  p.locator('#scopeForm summary').click()
  p.locator('#scopeForm iframe').wait_for()
  assert p.locator('#scopeForm iframe').get_attribute('src')=='https://thefullscope.substack.com/embed'
  assert p.evaluate('document.documentElement.scrollWidth<=innerWidth')
  p.evaluate('localStorage.removeItem("rotation-scope-next")')
  p.goto(url+'#finder');p.reload();p.wait_for_timeout(550)
  assert not p.locator('#scopePopup').is_visible()
  print(width,'passed')
