from playwright.sync_api import sync_playwright
import pathlib,os
with sync_playwright() as w:
 b=w.chromium.launch(executable_path=os.environ.get('CHROME_PATH'),args=['--no-sandbox'])
 for width in (390,1440,320):
  p=b.new_page(viewport={'width':width,'height':760})
  p.set_default_timeout(4500)
  errors=[]
  p.on('pageerror',lambda e:errors.append(str(e)))
  def handle(r):
   path=pathlib.Path('/tmp')/r.request.url.split('/')[-1]
   if path.name in ('5142731.png','1643409.png') and path.is_file():r.fulfill(path=path)
   else:r.abort()
  p.route('https://**',handle)
  p.add_init_script("localStorage.setItem('rotation-scope-next','9999999999999')")
  url=pathlib.Path('index.html').resolve().as_uri()
  p.goto(url+'#desk')
  p.wait_for_timeout(400)
  print(width,errors,p.evaluate('[scrollY,document.documentElement.scrollWidth,location.hash]'),flush=True)
  if os.getenv('CAPTURE'):p.screenshot(path=f'/tmp/entry{width}.png')
  assert p.locator('#scopePopup').is_visible()
  assert p.evaluate('scrollY===0 && document.documentElement.scrollWidth<=innerWidth')
  assert p.locator('.scopeCard iframe,.scopeCard input').count()==0
  assert p.locator('.scopeCard .scopeLink').count()==2
  for a in p.locator('.scopeCard .scopeLink').all():
   assert a.get_attribute('href')=='https://thefullscope.substack.com/subscribe'
  p.locator('#scopeLater').click()
  p.locator('#motion').click()
  assert p.locator('#motion').get_attribute('aria-label')=='Resume motion'
  p.locator('#showScope').click()
  p.keyboard.press('Escape')
  assert not p.locator('#scopePopup').is_visible()
  p.locator('#newsletter').scroll_into_view_if_needed()
  p.reload();p.wait_for_timeout(350)
  assert p.locator('#scopePopup').is_visible() and p.evaluate('scrollY===0')
  p.locator('#scopeClose').click()
  p.locator('#targetTeam').select_option('SAS')
  p.locator('[onclick="simTo()"]').click()
  assert p.locator('#priorRows .pickLine').count()==19
  p.evaluate("inspectCard(s.roster.findIndex(x=>x.name==='Cameron Boozer'),true)")
  assert '1643409' in p.locator('#cardData .large img').first.get_attribute('src')
  p.keyboard.press('Escape')
  assert not errors,errors
  print(width,'passed')
  p.close()
