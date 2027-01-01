"""Browser acceptance for personalized home; public sources isolated, no account writes."""
import functools,http.server,threading
from pathlib import Path
from playwright.sync_api import sync_playwright
ROOT=Path(__file__).resolve().parent.parent
class Quiet(http.server.SimpleHTTPRequestHandler):
 def log_message(self,*_): pass
server=http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(Quiet,directory=str(ROOT)))
threading.Thread(target=server.serve_forever,daemon=True).start()
base=f'http://127.0.0.1:{server.server_port}'
def stub(route):
 if 'scoreboard' in route.request.url:
  route.fulfill(json={'events':[]},headers={'access-control-allow-origin':'*'})
 else: route.fulfill(json={},headers={'access-control-allow-origin':'*'})
try:
 with sync_playwright() as p:
  browser=p.chromium.launch()
  for width in (390,1440):
   ctx=browser.new_context(viewport={'width':width,'height':860},reduced_motion='reduce')
   ctx.route('https://**/*',stub)
   ctx.add_init_script("localStorage.setItem('scopeSportsPrefs',JSON.stringify({teams:['NBA:SAS','NFL:DAL'],players:[]}))")
   page=ctx.new_page()
   page.goto(base+'/football.html#home',wait_until='domcontentloaded')
   personal=page.locator('.scopePersonal')
   personal.locator('[data-ph-control="filter-ALL"]').wait_for(timeout=20000)
   assert personal.get_by_text('Active view: All follows',exact=True).count()==1
   assert personal.locator('.ph-team').count()==2
   assert personal.locator('a[href="./daily-challenges.html"]').count()==1
   personal.locator('[data-ph-control="filter-NBA"]').click()
   assert personal.get_by_text('Active view: NBA follows',exact=True).count()==1
   personal.locator('[data-ph-control="focus-NFL:DAL"]').click()
   assert personal.get_by_text('Active view: Dallas Cowboys',exact=True).count()==1
   personal.get_by_text('Customize dashboard',exact=True).click()
   personal.locator('[data-ph-control="priority"]').select_option('games')
   assert personal.locator('details').evaluate('(el)=>el.open')
   assert 'Upcoming games' in personal.locator('.ph-grid .ph-card').first.inner_text()
   personal.locator('[data-ph-control="visible-news"]').uncheck()
   assert personal.get_by_role('heading',name='Relevant reported news').count()==0
   personal.locator('[data-ph-control="compact"]').check()
   assert personal.evaluate("(el)=>el.classList.contains('ph-compact')")
   personal.locator('[data-ph-control="days"]').select_option('3')
   assert personal.locator('details').evaluate('(el)=>el.open')
   page.reload(wait_until='domcontentloaded')
   personal.locator('[data-ph-control="filter-ALL"]').wait_for(timeout=20000)
   assert personal.evaluate("(el)=>el.classList.contains('ph-compact')")
   assert personal.locator('[data-ph-control="days"]').input_value()=='3'
   assert personal.get_by_role('heading',name='Relevant reported news').count()==0
   if not personal.locator('details').evaluate("(el)=>el.open"):personal.get_by_text('Customize dashboard',exact=True).click()
   personal.locator('[data-ph-control="reset"]').click()
   assert personal.get_by_text('Active view: All follows',exact=True).count()==1
   assert personal.get_by_role('heading',name='Relevant reported news').count()==1
   assert personal.locator('.ph-team').count()==2
   assert page.locator('#home .fsMediaQuick a').count()==4
   assert page.evaluate("Math.max(document.documentElement.scrollWidth,document.body.scrollWidth)<=innerWidth+2")
   ctx.close()
  browser.close()
 print('Personalized homepage: mobile and desktop preferences, route, accessibility and original dock verified.')
finally:
 server.shutdown()
