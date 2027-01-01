"""Actual hub and route-specific entry smoke. Offline fixture blocks all external requests."""
import functools,http.server,threading
from pathlib import Path
from playwright.sync_api import sync_playwright,expect
ROOT=Path(__file__).resolve().parents[1]
class Quiet(http.server.SimpleHTTPRequestHandler):
 def log_message(self,*args):pass
server=http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(Quiet,directory=str(ROOT)))
threading.Thread(target=server.serve_forever,daemon=True).start()
base=f'http://127.0.0.1:{server.server_port}'
routes=[('/index.html?sport=basketball#mock','nba-draft'),('/index.html?sport=basketball#desk','nba-trade'),('/football.html#draft','nfl-draft'),('/football.html#trade','nfl-trade'),('/football.html?hub=our-gm#home','fantasy'),('/daily-challenges.html','daily-challenges'),('/playbook.html?view=Build%20Your%20Dream%20Cast','dream-cast'),('/sports-center.html?view=my','my-scope'),('/scope-account.html','my-scope'),('/features.html',''),('/scope-fan-night.html#plan','fan-night-scheduler'),('/scope-fan-journal.html#films','journal-film-viewings'),('/fan-creator-studio.html?view=debate','creator-debate-rehearsal'),('/sports-literacy-lab.html?view=nfl-clock','literacy-nfl-clock'),('/scope-identity.html?tool=jersey','identity-jersey'),('/film-craft-lab.html?tool=frame','film-craft-frame'),('/scope-party.html?tool=quiz','party-quiz'),('/media-career-kit.html?tool=portfolio','career-portfolio'),('/sports-analytics-workshop.html?view=lineups','analytics-lineups'),('/fan-research-desk.html?view=ledger','research-evidence-ledger'),('/scope-game-day-trip.html#outing','trip-outing-comparison'),('/scope-discovery.html?view=market-map','discovery-market-map'),('/scope-rule-decision.html?view=bonus','rule-nba-bonus'),('/festival-curator-lab.html?tool=program','festival-program'),('/scope-tactics.html?tool=screen','tactics-screen'),('/fan-venue-ops.html?view=layout','venue-seat-block-sketch'),('/scope-rec-league.html?tool=fixtures','rec-fixtures'),('/production-utility-studio.html?tool=prompter','utility-prompter'),('/scope-tv-companion.html#episodes','tv-episode-tracker'),('/fan-word-puzzle.html?view=search','word-search-maker'),('/five-minute-arcade.html?game=tiles','five-minute-tiles'),('/sports-logic-arcade.html?view=equipment','logic-equipment'),('/scope-scorebook.html?tool=basketball','scorebook-basketball'),('/sports-physics-lab.html?view=arc','physics-ball-arc'),('/fan-illustration-studio.html?tool=card','illustration-card'),('/scope-collection-lab.html#shelf','collection-shelf-grid'),('/sports-data-detective.html?view=axis','detective-axis'),('/scope-access-lab.html?tool=contrast','access-contrast'),('/scope-mini-games.html?game=basketball','mini-basketball'),('/scope-mini-games.html?game=formation','mini-formation'),('/cinema-interactive-workshop.html?tool=branch','cinema-branch')]
with sync_playwright() as p:
 browser=p.chromium.launch()
 for width in [390,1440]:
  ctx=browser.new_context(viewport={'width':width,'height':844},service_workers='block')
  page=ctx.new_page();page.set_default_timeout(20000)
  page.route('https://**/*',lambda r:r.fulfill(json={'events':[]} if 'scoreboard' in r.request.url else {},headers={'access-control-allow-origin':'*'}))
  page.goto(base+'/tutorials.html?view=nba-draft',wait_until='domcontentloaded')
  expect(page.locator('#tutorial-list .t-card')).to_have_count(12)
  expect(page.locator('#selected-title')).to_have_text('NBA Draft Machine')
  assert page.locator('video').count()==1 and page.locator('video').evaluate('(v)=>v.controls&&!v.autoplay&&v.paused')
  assert page.locator('track').get_attribute('kind')=='captions'
  assert page.locator('#try-feature').get_attribute('href')=='./?sport=basketball#mock'
  expect(page.locator('#selected-teaser')).to_contain_text('franchise')
  page.locator('#close-tutorial').click();assert page.locator('video').count()==0
  page.locator('#tutorial-next').click();expect(page.locator('#tutorial-list .t-card')).to_have_count(12)
  page.locator('#tutorial-search').fill('Timed Trailer Storyboard');expect(page.locator('#tutorial-list .t-card')).to_have_count(1)
  page.locator('#tutorial-search').fill('')
  assert page.evaluate('document.documentElement.scrollWidth<=innerWidth+1')
  for route,id in routes:
   page.goto(base+route,wait_until='domcontentloaded')
   entry=page.locator('#scope-tutorial-entry');expect(entry).to_be_visible()
   expect(entry).to_have_attribute('href','./tutorials.html'+('?view='+id if id else ''),timeout=10000)
   href=entry.get_attribute('href')
   assert href=='./tutorials.html'+('?view='+id if id else ''),(route,href)
   assert page.locator('#scope-tutorial-entry').count()==1
  ctx.close()
 browser.close()
server.shutdown()
print('PASS actual feature links and video tutorial hub at 390/1440')
