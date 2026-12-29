import functools, http.server, json, os, threading
from pathlib import Path
from playwright.sync_api import sync_playwright
ROOT=Path(__file__).resolve().parent.parent if Path(__file__).resolve().parent.name=='tools' else Path(__file__).resolve().parent
class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self,*args): pass
server=http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(Quiet,directory=str(ROOT)))
threading.Thread(target=server.serve_forever,daemon=True).start()
base=f'http://127.0.0.1:{server.server_port}'
def feed(route):
    url=route.request.url
    obj=None
    if 'scope_news' in url: obj=[{'league':'nba','title':'Spurs report: team news','posted':'2026-12-28T10:00:00Z','link':'https://news.google.com/rss/articles/test','publisher':'Fixture'}]
    elif 'scope_arena' in url: obj={'games':[]}
    elif '/teams?limit=' in url:
        l='nba' if '/nba/' in url else 'nfl'
        obj={'sports':[{'leagues':[{'teams':[{'team':{'id':'24','abbreviation':'SA' if l=='nba' else 'NE','displayName':'San Antonio Spurs' if l=='nba' else 'New England Patriots'}}]}]}]}
    elif '/teams/24/roster' in url:
        obj={'athletes':[{'position':'Guard','items':[{'id':'99999','displayName':'Jordan McLaughlin','position':{'abbreviation':'G'},'jersey':'0','age':30,'displayHeight':'6 ft 0 in','headshot':{'href':'https://a.espncdn.com/i/headshots/nba/players/full/99999.png'}}]}]} if '/nba/' in url else {'athletes':[{'id':'4362890','displayName':'Ben Brown','position':{'abbreviation':'C'},'jersey':'66','age':28}]}
    elif '/teams/24/schedule' in url:
        obj={'events':[{'id':'12345','date':'2026-12-28T23:00:00Z','competitions':[{'competitors':[{'homeAway':'away','team':{'abbreviation':'SA' if '/nba/' in url else 'NE','id':'24'},'score':{'value':102}},{'homeAway':'home','team':{'abbreviation':'BOS' if '/nba/' in url else 'BUF','id':'2'},'score':{'value':100}}],'status':{'type':{'state':'post','completed':True,'shortDetail':'Final'}}}]}]}
    if obj is not None: route.fulfill(json=obj,headers={'access-control-allow-origin':'*'})
    elif route.request.resource_type=='image': route.fulfill(status=200,content_type='image/svg+xml',body='<svg xmlns="http://www.w3.org/2000/svg" width="100" height="100"><circle cx="50" cy="50" r="30" fill="#4bddd0"/></svg>')
    else: route.abort()
with sync_playwright() as p:
    opts={'headless':True,'args':['--no-sandbox']}
    if os.environ.get('LOCAL_CHROMIUM'): opts['executable_path']=os.environ['LOCAL_CHROMIUM']
    browser=p.chromium.launch(**opts)
    page=browser.new_page(viewport={'width':390,'height':844})
    page.route('https://**/*',feed)
    def visit(path):
        page.goto(base+'/'+path,wait_until='domcontentloaded')
        page.locator('.sc-hero h1').filter(has_not_text='Sports Center').wait_for()
    visit('sports-center.html?view=teams&league=NBA')
    assert page.locator('.sc-team-link').count()==30
    page.get_by_role('searchbox',name='Search teams').fill('spurs')
    assert page.locator('.sc-team-link').count()==1
    page.locator('.sc-team-link').click()
    page.get_by_text('ESPN roster retrieved now.',exact=False).wait_for()
    assert page.locator('.sc-hero h1').inner_text()=='San Antonio Spurs'
    assert page.get_by_text('Tim Duncan',exact=True).count()==1
    assert page.locator('.sc-player .sc-avatar img').count()==1
    page.get_by_role('button',name='Box score',exact=True).wait_for()
    page.get_by_role('button',name='☆ Follow team').click()
    page.get_by_role('button',name='★ Following').wait_for()
    page.locator('.sc-player').click()
    assert page.locator('.sc-hero h1').inner_text()=='Jordan McLaughlin'
    page.get_by_role('button',name='☆ Follow player').click()
    visit('sports-center.html?view=my&league=NBA')
    page.get_by_text('San Antonio Spurs',exact=True).wait_for()
    page.get_by_text('Jordan McLaughlin',exact=True).wait_for()
    visit('sports-center.html?view=teams&league=NFL')
    assert page.locator('.sc-team-link').count()==32
    page.get_by_role('searchbox',name='Search teams').fill('Patriots')
    page.locator('.sc-team-link').click()
    page.get_by_text('ESPN roster retrieved now.',exact=False).wait_for()
    assert page.get_by_text('Tom Brady',exact=True).count()==1
    assert page.get_by_text('Ben Brown',exact=True).count()==1
    assert page.get_by_role('button',name='Box score',exact=True).count()==1 or page.get_by_role('button',name='Box score',exact=True).wait_for() is None
    for width in (320,390,1440):
        page.set_viewport_size({'width':width,'height':844})
        assert page.evaluate('document.documentElement.scrollWidth <= innerWidth+1'), f'Overflow at {width}'
    visit('sports-center.html?view=rankings&league=NBA')
    page.locator('.sc-rankline').first.wait_for()
    assert page.locator('.sc-rankline').count()==30
    assert page.locator('.sc-progress').count()==8
    first=page.locator('.sc-rankline').first.inner_text()
    page.locator('.sc-rankline').first.locator('button').last.click()
    assert page.locator('.sc-rankline').first.inner_text()!=first
    # Offline feed must still show the full published snapshot.
    page.unroute('https://**/*',feed)
    page.route('https://**/*',lambda r:r.abort())
    visit('sports-center.html?view=team&league=NBA&team=SAS')
    page.get_by_text('Live roster unavailable.',exact=False).wait_for()
    assert page.locator('.sc-player').count()>10
    assert page.get_by_text('Tim Duncan',exact=True).count()==1
    browser.close()
server.shutdown()
print('PASS: 62 franchise listings, live and fallback roster, headshots, legends, box scores, profile and favorites, mobile/desktop, rankings')
