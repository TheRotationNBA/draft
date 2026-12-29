"""Responsive analytics tests using representative ESPN feed shapes and controlled failures."""
import os, threading
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from datetime import datetime,timedelta,timezone
from zoneinfo import ZoneInfo
from playwright.sync_api import sync_playwright

def check(browser, root, width):
    page=browser.new_page(viewport={'width':width,'height':910})
    page.set_default_timeout(10000);errors=[]
    page.on('pageerror',lambda e:errors.append(str(e)))
    page.route('https://**',lambda r:r.abort())
    yesterday=(datetime.now(ZoneInfo('America/New_York')).date()-timedelta(days=1)).isoformat()
    def team(i,abbr,name,w,l):
        return dict(team=dict(id=str(i),abbreviation=abbr,displayName=name),stats=[dict(name='wins',value=w,displayValue=str(w)),dict(name='losses',value=l,displayValue=str(l)),dict(name='winPercent',value=w/(w+l),displayValue='%.3f'%(w/(w+l))),dict(name='pointsFor',value=400,displayValue='400'),dict(name='pointsAgainst',value=250,displayValue='250')])
    nba=[team(11,'DEN','Denver Nuggets',21,9),team(12,'BOS','Boston Celtics',17,13)]
    nfl=[team(21,'DAL','Dallas Cowboys',9,6),team(22,'PHI','Philadelphia Eagles',10,5)]
    def stands(r):
        group='NFC East' if '/nfl/' in r.request.url else 'League'
        r.fulfill(json=dict(children=[dict(name=group,standings=dict(entries=list(reversed(nfl)) if '/nfl/' in r.request.url else list(reversed(nba))))]))
    page.route('https://site.api.espn.com/apis/v2/sports/**/standings',stands)
    def game(league='NBA'):
        a,b=(nba if league=='NBA' else nfl)
        return dict(id='1234',date=yesterday+'T20:00:00Z',competitions=[dict(date=yesterday+'T20:00:00Z',status=dict(type=dict(completed=True,state='post',shortDetail='Final')),competitors=[dict(homeAway='away',team=a['team'],score='101'),dict(homeAway='home',team=b['team'],score='98')])])
    def scoreboard(r):
        l='NFL' if '/nfl/' in r.request.url else 'NBA'; date=r.request.url.split('dates=')[-1].split('&')[0]
        r.fulfill(json=dict(events=[game(l)] if date==yesterday.replace('-','') else []))
    page.route('https://site.api.espn.com/**/scoreboard?*',scoreboard)
    page.route('https://site.api.espn.com/**/teams/*/schedule',lambda r:r.fulfill(json=dict(events=[game('NFL' if '/nfl/' in r.request.url else 'NBA')])))
    def summary(r):
        l='NFL' if '/nfl/' in r.request.url else 'NBA'; g=game(l); c=g['competitions'][0]
        athletes=[dict(athlete=dict(id='1',displayName='Test Leader'),stats=['31','12','8'] if l=='NBA' else ['315','3']),dict(athlete=dict(id='2',displayName='Test Runner'),stats=['18','6','11'] if l=='NBA' else ['201','1'])]
        r.fulfill(json=dict(header=dict(id=g['id'],competitions=[c]),boxscore=dict(teams=[],players=[dict(team=c['competitors'][0]['team'],statistics=[dict(name='passing' if l=='NFL' else 'player stats',labels=['YDS','TD'] if l=='NFL' else ['PTS','REB','AST'],athletes=athletes)])])))
    page.route('https://site.api.espn.com/**/summary?*',summary)
    page.goto(root+'stats.html?league=NBA',wait_until='domcontentloaded')
    content=page.locator('#st-content')
    content.get_by_role('button',name='Denver Nuggets',exact=True).wait_for()
    assert 'Denver Nuggets' in content.locator('.st-highlight').inner_text()
    assert page.locator('.rotationDesk').count()==1
    assert page.locator('.st-brand img').get_attribute('src')=='./full-scope.svg'
    content.get_by_label('Find a team').fill('Boston')
    assert content.get_by_role('button',name='Denver Nuggets',exact=True).count()==0
    content.get_by_label('Find a team').fill('')
    content.get_by_role('button',name='Denver Nuggets',exact=True).click()
    content.get_by_role('table',name='Completed games').wait_for()
    assert 'W 101–98' in content.inner_text()
    page.get_by_role('button',name='Compare teams',exact=True).click()
    content.get_by_label('Team A').select_option('11')
    content.get_by_label('Team B').select_option('12')
    content.get_by_text('Compare DEN vs BOS',exact=True).wait_for()
    content.get_by_label('Team A').select_option('12')
    content.get_by_text('Compare BOS vs BOS',exact=True).wait_for()
    page.get_by_role('button',name='Daily leaders',exact=True).click()
    content.get_by_role('table',name='Top 20 Points').wait_for()
    assert 'Test Leader' in content.get_by_role('table',name='Top 20 Points').inner_text()
    content.get_by_label('Stat category').select_option('ast')
    content.get_by_role('table',name='Top 20 Assists').wait_for()
    assert 'Test Runner' in content.get_by_role('table',name='Top 20 Assists').locator('tbody tr').first.inner_text()
    content.get_by_role('button',name='Box score').first.click()
    page.get_by_role('dialog',name='Game box score').wait_for()
    page.get_by_role('button',name='Close ×').click()
    page.locator('.st-hero').get_by_role('button',name='NFL',exact=True).click()
    content.get_by_role('table',name='Top 20 Passing yards').wait_for()
    assert '315' in content.get_by_role('table',name='Top 20 Passing yards').inner_text()
    # Explicitly block the season statistics API, to verify the published fallback.
    page.route('https://sports.core.api.espn.com/**/types/2/leaders',lambda r:r.fulfill(status=503,json={}))
    page.get_by_role('button',name='Season leaders',exact=True).click()
    content.get_by_role('table',name='Season Passing yards').wait_for()
    assert 'Passing yards' in content.inner_text()
    content.get_by_label('Season stat category').select_option('receivingYards')
    content.get_by_role('table',name='Season Receiving yards').wait_for()
    assert content.get_by_role('table',name='Season Receiving yards').locator('tbody tr').count()==20
    content.locator('[data-season-source="snapshot"][data-season-state="ready"]').wait_for()
    # A controlled successful regular-season source must be labeled live.
    def season_response(r):
        r.fulfill(json={'categories':[{'name':'receivingYards','leaders':[{'athlete':{'id':'4430878'},'team':{'id':'26'},'value':4321}]}]},headers={'access-control-allow-origin':'*'})
    page.route('https://sports.core.api.espn.com/**/types/2/leaders',season_response)
    content.get_by_role('button',name='Refresh',exact=True).click()
    content.locator('[data-season-source="live"][data-season-state="ready"]').wait_for()
    assert '4,321' in content.get_by_role('table',name='Season Receiving yards').inner_text()
    page.get_by_role('button',name='Standings',exact=True).click()
    content.get_by_role('button',name='Dallas Cowboys',exact=True).wait_for()
    assert page.evaluate('document.documentElement.scrollWidth')<=width
    page.route('https://site.api.espn.com/apis/v2/sports/**/standings', lambda r:r.fulfill(status=503,json={}))
    content.get_by_role('button',name='Refresh standings').click()
    content.get_by_text('Data temporarily unavailable',exact=True).wait_for()
    assert not errors,errors
    page.close()
    print('PASS Stats Center NBA/NFL standings, search, team log, comparisons, daily leaders, box scores, unavailable feed:',width,flush=True)

if __name__=='__main__':
    server=ThreadingHTTPServer(('127.0.0.1',0),SimpleHTTPRequestHandler)
    threading.Thread(target=server.serve_forever,daemon=True).start()
    with sync_playwright() as p:
        browser=p.chromium.launch(executable_path=os.getenv('CHROMIUM_PATH'))
        for width in [320,390,1440]:check(browser,f'http://127.0.0.1:{server.server_port}/',width)
        browser.close()
    server.shutdown()

