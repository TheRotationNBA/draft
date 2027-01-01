"""Test magazine destinations, branded cards and subscription/biography navigation on phone and desktop."""
import threading
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from playwright.sync_api import sync_playwright,expect

def check(browser,root,width):
    page=browser.new_page(viewport={'width':width,'height':900});page.set_default_timeout(12000)
    page.route('https://**',lambda r:r.abort())
    errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
    page.goto(root+'football.html#home',wait_until='domcontentloaded')
    expect(page.locator('#home > .fsSubRail')).to_be_visible()
    expect(page.locator('#home .rd-brand-masthead .seal')).to_be_visible()
    expect(page.locator('#home .scopeHubCard .fsFeatureMark')).to_have_count(4)
    expect(page.locator('#scopeAuthor .fsAuthorIntro h2')).to_have_text('MEET NICK TORREY')
    expect(page.locator('#scopeAuthor .fsAuthorGrid .fsAuthorCard')).to_have_count(3)
    assert page.locator('#scopeAuthor #endCredit').count()==1
    assert page.locator('#scopeAuthor .fsAuthorActions a[href*="linkedin.com"]').count()==1
    assert page.evaluate('document.documentElement.scrollWidth')<=width
    page.goto(root+'football.html?hub=competition#home',wait_until='domcontentloaded')
    expect(page.locator('#hubPanel-competition .scopeHubLinks .fsFeatureMark').first).to_be_visible()
    assert page.locator('#hubPanel-competition .scopeHubLinks .fsFeatureMark').count()>=13
    assert page.evaluate('document.documentElement.scrollWidth')<=width
    page.goto(root+'features.html',wait_until='domcontentloaded')
    expect(page.locator('.featureList .featureCard')).to_have_count(12)
    expect(page.locator('.featureStatus').filter(has_text='300 guide entries')).to_be_visible()
    expect(page.locator('.featureCategoryGroup')).to_have_count(5)
    assert page.locator('.featureList .featureCard .featurePreview').count()==12
    page.get_by_role('button',name='Next →').click()
    expect(page.locator('.featurePager span')).to_have_text('Page 2 of 25')
    assert page.locator('.featureList .featureCard .featurePreview').count()==12
    page.get_by_role('button',name='← Previous').click()
    expect(page.locator('.featurePager span')).to_have_text('Page 1 of 25')
    rows=page.evaluate("window.FullScopeFeatures.map(({id,group,route,image,url})=>({id,group,route,image,url}))")
    assert set(["rule-nba-bonus","rule-nba-scoring","rule-nba-footwork","rule-nfl-flags","rule-nfl-goal","festival-program","festival-pairing","festival-review","festival-audience","festival-conflicts","tactics-screen","tactics-spacing","tactics-zone","tactics-assignment","venue-seat-block-sketch","venue-checkin-arithmetic","venue-parallel-rooms","venue-crew-rotation","venue-equipment-loadin","rec-fixtures","rec-rotation","rec-attendance","rec-practice","utility-prompter","utility-readtime","utility-captions","utility-chapters","utility-thumbnail","word-search-maker","word-crossword-builder","word-cryptogram","word-anagram-maker","word-ladder-maker","tv-episode-tracker","tv-spoiler-notes","tv-catchup-plan","tv-character-map","five-arcade-tile-slide","five-arcade-codebreaker","five-arcade-nonogram","five-arcade-pattern-recall","five-arcade-field-maze"]) <= {x['id'] for x in rows}
    assert set(["logic-equipment","logic-circuit","logic-routes","logic-scoregrid","scorebook-basketball","scorebook-football","scorebook-scouting","scorebook-recap","scorebook-calls","physics-ball-arc","physics-wall-reflection","physics-spin-visualizer","physics-court-geometry","physics-visual-response","illustration-card","illustration-comic","illustration-stickers","illustration-animation","collection-shelf-grid","collection-wishlist-priorities","collection-condition-log","collection-provenance-record","detective-axis","detective-denominator","detective-missing","detective-simpson","detective-schedule"]) <= {x['id'] for x in rows}
    assert set(["access-contrast","access-chart","access-alt","access-focus"]) <= {x['id'] for x in rows}
    assert {'mini-basketball','mini-formation','cinema-branch'} <= {x['id'] for x in rows}
    assert len(rows)==302 and len(set(x['id'] for x in rows))==302
    assert {'identity-badge','identity-jersey','identity-sign','identity-bracket','film-craft-frame','film-craft-light','film-craft-continuity','film-craft-edit','film-craft-production','party-quiz','party-pairs','party-tiers','party-score','party-words','career-portfolio','career-interview','career-pitch','career-calendar','career-media-kit','analytics-lineups','analytics-drives','analytics-pace','analytics-scoring','analytics-chart','research-evidence-ledger','research-source-compare','research-chronology','research-citations','research-interview','trip-outing-comparison','trip-expense-sharing','trip-season-budget','trip-access-checklist','trip-transport-worksheet','discovery-market-map','discovery-roster-path','discovery-film-path','discovery-distance'}.issubset({x['id'] for x in rows})
    assert {'scope-weekly-spotlight','video-playbook','fan-night-scheduler','fan-night-replay','fan-night-ready','fan-night-crew','fan-night-draw','fan-night-timer','arcade-roster-relay','arcade-memory','arcade-draft-order','arcade-stat-sprint','arcade-film-lockbox','creator-rundown','creator-match-bingo','creator-taste-map','creator-debate-rehearsal','coach-play-board','coach-shot-map','coach-drive-tracker','coach-film-notebook','daily-take','story-pitch','story-trailer','story-character','story-scene','story-review','journal-sports-outings','journal-film-viewings','journal-moments','journal-year-recap','journal-memorabilia','literacy-nba-clock','literacy-nfl-clock','literacy-nba-box','literacy-nfl-box','literacy-catch'}.issubset({x['id'] for x in rows})
    assert all(x['route'] and x['image'].startswith('data:image/png;base64,') and x['url'].endswith('feature='+x['id']) for x in rows)
    assert all(x['group']!='Staff only' for x in page.evaluate("[...document.querySelectorAll('.featureList .meta')].map(x=>({group:x.innerText}))"))
    hq=page.evaluate("window.FullScopeFeatures.filter(f=>f.group==='Full Scope HQ').map(({id,name,route,image,url})=>({id,name,route,image,url}))")
    expected={'explore','teams','players','history','my','news','rankings','compare','gameday','prospects','analysis','nick','scope360','warroom','vault','awards','daily','ask','sync','community','media'}
    assert len([x for x in rows if x['group']=='Full Scope Studio'])==13
    assert len(hq)==21 and len({f['image'] for f in hq})==21
    from urllib.parse import urlparse, parse_qs
    assert {parse_qs(urlparse(f['route']).query)['view'][0] for f in hq}==expected
    assert all(urlparse(f['route']).path=='sports-center.html' for f in hq)
    expected_labs={'daily-gm-lab':'gm-lab.html?view=daily','historical-what-if-lab':'gm-lab.html?view=whatif','player-comparison-lab':'fan-lab.html?view=compare','free-fan-predictions':'fan-lab.html?view=predict','movie-matchups':'movie-matchups.html','scope-achievement-passport':'scope-passport.html','nicks-picks-debates':'nick-debates.html'}
    assert {x['id']:x['route'] for x in rows if x['group']=='Fan Labs'}==expected_labs
    assert len([x for x in rows if x['group']=='Your Full Scope'])==6
    page.get_by_label('Filter features').select_option('Your Full Scope')
    expect(page.locator('.featureList .featureCard')).to_have_count(6)
    page.get_by_label('Filter features').select_option('Fan Labs')
    expect(page.locator('.featureList .featureCard')).to_have_count(7)
    page.get_by_label('Filter features').select_option('Full Scope HQ')
    expect(page.locator('.featureList .featureCard')).to_have_count(21)
    page.get_by_label('Search features').fill('Ask The Scope')
    expect(page.locator('.featureList .featureCard')).to_have_count(1)
    page.get_by_role('link',name='Feature details',exact=True).click()
    expect(page.locator('.featureFocus h2')).to_have_text('Ask The Scope')
    assert page.locator('.featureFocus a',has_text='Open feature').get_attribute('href')=='sports-center.html?view=ask&league=NBA'
    assert page.locator('.featureFocus .titleRow img').evaluate('(im)=>im.complete&&im.naturalWidth===96')
    expect(page.locator('.featureFocus .featurePreview > img')).to_have_attribute('src','./tutorials/hq-ask.jpg')
    assert page.locator('.featureFocus .featurePreview > img').evaluate('(im)=>im.complete&&im.naturalWidth>0')
    assert page.evaluate('document.documentElement.scrollWidth')<=width
    page.goto(root+'features.html',wait_until='domcontentloaded')
    page.get_by_label('Search features').fill('Private 1-v-1 Draft Duel')
    expect(page.locator('.featureList .featureCard')).to_have_count(1)
    page.get_by_role('link',name='Feature details',exact=True).click()
    expect(page.locator('.featureFocus h2')).to_have_text('Private 1-v-1 Draft Duel')
    assert page.locator('.featureFocus a',has_text='Open feature').get_attribute('href')=='draft-duel.html'
    assert page.evaluate('document.documentElement.scrollWidth')<=width
    page.goto(root+'features.html?feature=analytics-subscriber-snapshots',wait_until='domcontentloaded')
    expect(page.locator('.featureFocus p',has_text='Staff use only.')).to_be_visible()
    assert page.locator('.featureFocus a',has_text='Open staff sign-in').get_attribute('href')=='admin.html'
    assert not errors,errors
    page.close();print('PASS original feature marks, publication CTAs, biography, 302 guide entries (300 public), responsive guide and staff distinction',width,flush=True)

if __name__=='__main__':
    server=ThreadingHTTPServer(('127.0.0.1',0),SimpleHTTPRequestHandler)
    threading.Thread(target=server.serve_forever,daemon=True).start()
    with sync_playwright() as p:
        b=p.chromium.launch()
        for w in [320,390,1440]:check(b,f'http://127.0.0.1:{server.server_port}/',w)
        b.close()
    server.shutdown()
