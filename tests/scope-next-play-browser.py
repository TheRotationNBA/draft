"""Integrated visitor entry smoke; isolated fixtures, no production or account writes."""
from pathlib import Path
from playwright.sync_api import sync_playwright
from http.server import SimpleHTTPRequestHandler,ThreadingHTTPServer
from threading import Thread
from datetime import datetime,timezone
import functools,os
class Quiet(SimpleHTTPRequestHandler):
 def log_message(self,*a):pass
root=Path(__file__).resolve().parents[1]
s=ThreadingHTTPServer(('127.0.0.1',0),functools.partial(Quiet,directory=str(root)));Thread(target=s.serve_forever,daemon=True).start()
base=f'http://127.0.0.1:{s.server_port}/'
headlines=[{'league':'nfl','title':'MLB baseball standings and trades','publisher':'Example','posted':datetime.now(timezone.utc).isoformat(),'link':'https://news.google.com/rss/articles/notfootball'},{'league':'nba','title':'Spurs new roster report','publisher':'NBA.com','posted':datetime.now(timezone.utc).isoformat(),'link':'https://news.google.com/rss/articles/genuine1'},{'league':'nfl','title':'Bengals Ravens SGP parlay picks, bets, props from SportsLine AI','publisher':'CBS Sports','posted':datetime.now(timezone.utc).isoformat(),'link':'https://news.google.com/rss/articles/bet1'}]
routes=['scope-arcade.html?game=roster-relay','fan-creator-studio.html?view=rundown','scope-coach-lab.html?view=board','scope-fan-night.html#plan','scope-fan-polls.html','story-workshop.html?tool=pitch','scope-fan-journal.html#sports','sports-literacy-lab.html?view=nba-clock','scope-weekly-spotlight.html','scope-identity.html?tool=badge','film-craft-lab.html?tool=frame','scope-party.html?tool=quiz','media-career-kit.html?tool=portfolio','sports-analytics-workshop.html?view=lineups','fan-research-desk.html?view=ledger','scope-game-day-trip.html#outing','scope-discovery.html?view=market-map','tutorials.html','scope-rule-decision.html?view=bonus','festival-curator-lab.html?tool=program','scope-tactics.html?tool=screen','fan-venue-ops.html?view=layout','scope-rec-league.html?tool=fixtures','production-utility-studio.html?tool=prompter','fan-word-puzzle.html?view=search','scope-tv-companion.html#episodes','five-minute-arcade.html?game=tiles','sports-logic-arcade.html?view=equipment','scope-scorebook.html?tool=basketball','sports-physics-lab.html?view=arc','fan-illustration-studio.html?tool=card','scope-collection-lab.html#shelf','sports-data-detective.html?view=axis','scope-access-lab.html?tool=contrast','scope-mini-games.html?game=basketball','scope-mini-games.html?game=formation','cinema-interactive-workshop.html?tool=branch']
with sync_playwright() as p:
 b=p.chromium.launch(executable_path=os.getenv('CHROMIUM_PATH') or None,args=['--no-sandbox'])
 for width in [390,1440]:
  page=b.new_page(viewport={'width':width,'height':850},service_workers='block',reduced_motion='reduce')
  page.route('https://**/*',lambda r:r.abort())
  page.route('**/rest/v1/rpc/scope_news',lambda r:r.fulfill(json=headlines,headers={'access-control-allow-origin':'*','access-control-allow-methods':'POST, OPTIONS','access-control-allow-headers':'apikey, authorization, content-type, x-client-info'}))
  page.goto(base+'football.html#home',wait_until='domcontentloaded')
  page.locator('#scope-next-launch-link').wait_for(state='visible');page.locator('#scope-home-weekly-spotlight .swCard').wait_for(state='visible')
  assert page.locator('#scope-welcome-reel').count()==1
  assert page.locator('.rotationDesk').count()>=1 and page.locator('#castleSpotlight').count()==1
  page.get_by_text('Spurs new roster report',exact=False).first.wait_for(timeout=12000);assert page.get_by_text('Bengals Ravens SGP parlay picks',exact=False).count()==0;assert page.get_by_text('MLB baseball standings and trades',exact=False).count()==0
  assert page.evaluate('document.documentElement.scrollWidth<=innerWidth')
  page.locator('#scope-next-launch-link a').click();assert 'scope-next-play.html' in page.url
  assert page.locator('.np-grid article').count()>=8
  for route in routes:
   page.goto(base+route,wait_until='domcontentloaded');page.wait_for_timeout(170);assert page.locator('body').inner_text().strip();assert page.evaluate('document.documentElement.scrollWidth<=innerWidth'),f'{width} {route} overflow'
  page.goto(base+'features.html',wait_until='domcontentloaded')
  page.locator('.featureList .featureCard').first.wait_for(state='visible')
  assert page.locator('.featureList .featureCard').count()==12
  assert '300 guide entries' in page.locator('.featureStatus').all_text_contents()[-1]
  page.goto(base+'football.html?hub=magazines#home',wait_until='domcontentloaded');assert page.locator('#scope-next-launch-link').count()==0
  page.close();print(f'{width}px visitor hub/landing/routes/no betting fixtures PASS')
 b.close()
s.shutdown()
