"""Visual regression of shared polish and contextual official sports highlight links.
Uses repository fixtures and does not load third-party video or mutate services."""
from playwright.sync_api import sync_playwright, expect
from http.server import SimpleHTTPRequestHandler,ThreadingHTTPServer
from pathlib import Path
import threading,os
ROOT=Path(__file__).resolve().parents[1]
class Quiet(SimpleHTTPRequestHandler):
 def __init__(self,*a,**k):super().__init__(*a,directory=str(ROOT),**k)
 def log_message(self,*_):pass
server=ThreadingHTTPServer(('127.0.0.1',0),Quiet)
threading.Thread(target=server.serve_forever,daemon=True).start()
base=f'http://127.0.0.1:{server.server_port}/'
paths=[
 ('index.html?sport=basketball','NBA'),('football.html#draft','NFL'),
 ('sports-center.html?view=teams&league=NBA','NBA'),('sports-center.html?view=teams&league=NFL','NFL'),
 ('sports-center.html?view=player&league=NBA&team=SAS&name=Stephon+Castle&id=4845367','NBA'),
 ('stats.html?view=standings&league=NBA','NBA'),('stats.html?view=standings&league=NFL','NFL'),
 ('standings.html','NBA'),('sports-studio.html?view=prime&league=NFL','NFL'),
 ('football.html#home',None),('football.html?hub=cinema#home',None),('movie-matchups.html',None),
 ('scope-universe.html?view=cinema',None),('features.html',None),('playbook.html',None),
 ('draft-duel.html',None),('gm-lab.html',None),('fan-lab.html',None),('scope-passport.html',None),
 ('nick-debates.html',None),('scope-account.html',None),('scope-fan-competition.html',None),
 ('scope-notifications.html',None),('scope-editorial-growth.html',None),('start-here.html',None)
]
try:
 with sync_playwright() as pw:
  browser=pw.chromium.launch(executable_path=os.getenv('CHROMIUM_PATH'))
  for width in (390,1440):
   for path,league in paths:
    print('Checking',width,path,flush=True)
    page=browser.new_page(viewport={'width':width,'height':900},has_touch=width<600,service_workers='block')
    page.route('https://**',lambda r:r.abort())
    page.goto(base+path,wait_until='domcontentloaded')
    page.wait_for_function("document.documentElement.dataset.scopePolish==='1'")
    rail=page.locator('#scope-sport-highlights')
    if league:
     expect(rail).to_be_visible()
     expect(rail).to_have_attribute('data-league',league)
     cards=rail.locator('.scope-sport-highlight-card')
     assert cards.count()==(3 if league=='NBA' else 2),(width,path,cards.count())
     hrefs=cards.evaluate_all("els=>els.map(e=>e.getAttribute('href'))")
     if league=='NBA':assert all('nba.com/' in s for s in hrefs) and all('nfl.com/' not in s for s in hrefs),hrefs
     else:assert any('jaguars-vs-cowboys' in s for s in hrefs) and any('patriots-vs-jets' in s for s in hrefs) and all('nba.com/' not in s for s in hrefs),hrefs
     assert cards.evaluate_all("els=>els.every(e=>e.target==='_blank'&&e.rel.includes('noopener')&&e.getBoundingClientRect().height>=44)")
     assert rail.locator('iframe,video,audio').count()==0
     if path.startswith('stats.html') and league=='NBA':
      page.locator('.st-hero .st-tabs button[data-league="NFL"]').click()
      expect(rail).to_have_attribute('data-league','NFL')
      expect(rail.locator('.scope-sport-highlight-card')).to_have_count(2)
      page.locator('.st-hero .st-tabs button[data-league="NBA"]').click()
      expect(rail).to_have_attribute('data-league','NBA')
    else:
     assert rail.count()==0 or not rail.is_visible(),(width,path)
     if path=='football.html#home':
      expect(page.locator('#fs-highlights .fsHighlightCard')).to_have_count(5)
      expect(page.locator('#castleSpotlight .fsSpursChoice')).to_have_count(3)
      expect(page.locator('.fsBroadcastDock a')).to_have_count(4)
    assert page.evaluate('document.documentElement.scrollWidth<=innerWidth+1'),('overflow',width,path,page.evaluate('document.documentElement.scrollWidth'))
    page.close()
  browser.close()
finally:server.shutdown()
print('PASS 25 routes, 390/1440 widths, contextual NBA/NFL links and league switching; no navigation removed.')
