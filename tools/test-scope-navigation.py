"""Responsive, public navigation and search smoke test; no real account or cloud use."""
import functools,http.server,threading
from pathlib import Path
from playwright.sync_api import sync_playwright
ROOT=Path(__file__).resolve().parent.parent
class Quiet(http.server.SimpleHTTPRequestHandler):
 def log_message(self,*args): pass
server=http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(Quiet,directory=str(ROOT)))
threading.Thread(target=server.serve_forever,daemon=True).start()
base=f'http://127.0.0.1:{server.server_port}'
def stub(route):
 if 'scoreboard' in route.request.url:
  route.fulfill(json={'events':[]},headers={'access-control-allow-origin':'*'})
 else: route.fulfill(json={},headers={'access-control-allow-origin':'*'})
with sync_playwright() as p:
 browser=p.chromium.launch()
 ctx=browser.new_context(viewport={'width':1440,'height':900},reduced_motion='reduce')
 page=ctx.new_page();page.route('https://**/*',stub)
 page.goto(base+'/football.html#home',wait_until='domcontentloaded')
 page.locator('.scope-next-tools').wait_for()
 assert page.locator('#home .scope-next-cinema').count()==1
 assert page.locator('#home .fsFeatured').count()==1
 assert page.locator('#home .scope-next-feature-game').count()==1
 assert page.locator('#home .fsCoverage').bounding_box()['y']<page.locator('#home .scope-next-cinema').bounding_box()['y']
 assert page.locator('#home .fsBroadcastDock').is_visible()
 assert page.locator('#home .fsBroadcastDock').bounding_box()['y']<page.locator('#home .fsCoverage').bounding_box()['y']
 assert page.locator('#home .rotationDesk').count()>=1
 page.locator('.scope-next-tools').get_by_role('button',name='Search',exact=True).click()
 box=page.locator('.scope-next-dialog');box.get_by_role('button',name='Player',exact=True).click()
 box.get_by_role('searchbox').fill('Dak Prescott')
 hit=box.get_by_role('link',name='Dak Prescott',exact=False);hit.wait_for()
 assert 'sports-center.html?view=player&league=NFL&team=DAL' in hit.get_attribute('href')
 box.get_by_role('button',name='Save favorite Dak Prescott').click()
 box.get_by_role('button',name='My shortcuts',exact=True).click()
 box.get_by_role('link',name='Dak Prescott',exact=False).wait_for()
 box.get_by_role('button',name='Close',exact=True).click()
 for width in [320,390,760,1440]:
  page.set_viewport_size({'width':width,'height':844})
  assert page.evaluate('document.documentElement.scrollWidth<=innerWidth+1'),width
  if width<=760:
   bar=page.locator('.scope-next-bar');bar.wait_for()
   assert bar.locator('a').count()==4
   assert page.evaluate("document.body.getBoundingClientRect().bottom<=document.querySelector('.scope-next-bar').getBoundingClientRect().top+2"),page.evaluate("({url:location.href,body:{top:document.body.getBoundingClientRect().top,bottom:document.body.getBoundingClientRect().bottom,height:getComputedStyle(document.body).height,overflow:getComputedStyle(document.body).overflowY,scroll:document.body.scrollTop},bar:{top:document.querySelector('.scope-next-bar').getBoundingClientRect().top,bottom:document.querySelector('.scope-next-bar').getBoundingClientRect().bottom,cssTop:getComputedStyle(document.querySelector('.scope-next-bar')).top},viewport:innerHeight,winScroll:scrollY})")
   assert page.evaluate('document.body.scrollWidth<=document.body.clientWidth+1')
   bar.get_by_role('button',name='More',exact=True).click()
   box.get_by_role('link',name='Film Room',exact=True).wait_for()
   box.get_by_role('button',name='Search',exact=True).click()
   box.get_by_role('button',name='Movie',exact=True).click();box.get_by_role('searchbox').fill('Gatto')
   box.get_by_role('link',name='Gatto',exact=False).wait_for()
   box.get_by_role('button',name='Close',exact=True).click()
   page.evaluate("document.body.scrollTop=500;window.scopeScrollTo(0,0)")
   assert page.evaluate('document.body.scrollTop')==0
  else: assert not page.locator('.scope-next-bar').is_visible()
 for path in ['index.html?sport=basketball','football.html#draft','sports-center.html?view=my','sports-studio.html?view=prime','scope-universe.html?view=cinema','features.html','playbook.html','stats.html','standings.html','draft-duel.html']:
  page.goto(base+'/'+path,wait_until='domcontentloaded')
  page.locator('.scope-next-tools').wait_for(state='attached')
  page.set_viewport_size({'width':390,'height':844});page.locator('.scope-next-bar').wait_for()
  popup=page.locator('#scopePopup[open] #scopeLater')
  if popup.count():popup.click()
  page.locator('.scope-next-bar').get_by_role('button',name='More',exact=True).click()
  box.get_by_role('button',name='My shortcuts',exact=True).click();box.get_by_role('link',name='Dak Prescott',exact=False).wait_for()
  box.get_by_role('button',name='Close',exact=True).click()
 page.set_viewport_size({'width':390,'height':844})
 for path,selector in [('index.html?sport=basketball#mock','#vintage.scopeArchive'),('football.html#draft','#nflVintage.scopeArchive')]:
  page.goto(base+'/'+path,wait_until='domcontentloaded')
  page.locator('.scope-next-bar').wait_for()
  popup=page.locator('#scopePopup[open] #scopeLater')
  if popup.count():popup.click()
  panel=page.locator(selector);panel.wait_for(state='visible');panel.scroll_into_view_if_needed()
  target=panel.get_by_role('button',name='Next legend');target.scroll_into_view_if_needed()
  assert page.evaluate("document.body.getBoundingClientRect().bottom<=document.querySelector('.scope-next-bar').getBoundingClientRect().top+2"),page.evaluate("({url:location.href,body:{top:document.body.getBoundingClientRect().top,bottom:document.body.getBoundingClientRect().bottom,height:getComputedStyle(document.body).height,overflow:getComputedStyle(document.body).overflowY,scroll:document.body.scrollTop},bar:{top:document.querySelector('.scope-next-bar').getBoundingClientRect().top,bottom:document.querySelector('.scope-next-bar').getBoundingClientRect().bottom,cssTop:getComputedStyle(document.querySelector('.scope-next-bar')).top},viewport:innerHeight,winScroll:scrollY})")
  assert target.evaluate("e=>{let r=e.getBoundingClientRect();return e.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2))}")
  slug=panel.get_attribute('data-legend');target.click();assert panel.get_attribute('data-legend')!=slug
  page.evaluate("window.scopeScrollTo({top:200,left:0,behavior:'instant'})")
  y=page.evaluate('document.body.scrollTop');assert y>0
  page.set_viewport_size({'width':1440,'height':844})
  page.wait_for_function('(y)=>Math.abs(window.scrollY-y)<3',arg=y)
  page.set_viewport_size({'width':390,'height':844})
  page.wait_for_function('(y)=>Math.abs(document.body.scrollTop-y)<3',arg=y)
  page.evaluate("window.scopeScrollTo(0,0)");assert page.evaluate('document.body.scrollTop')==0
 ctx.close();browser.close()
server.shutdown()
print('PASS: integrated public navigation, existing article carousel and scoreboard, mobile tabs, search and local favorite persistence')
