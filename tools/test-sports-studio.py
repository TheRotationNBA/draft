"""Exercise studio's actual routes, deterministic fixture feeds and responsive interactions."""
import threading, os
from datetime import datetime, timedelta, timezone
from zoneinfo import ZoneInfo
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from playwright.sync_api import sync_playwright, expect

def check(browser,root,width):
    now=datetime.now(timezone.utc)
    today=now.astimezone(ZoneInfo('America/New_York')).date()
    tomorrow=(today+timedelta(days=1)).isoformat()
    later=tomorrow+'T23:00:00Z'
    def ev(id,a,b,state='pre',sa=None,sb=None,day=later):
        return dict(id=id,date=day,competitions=[dict(date=day,competitors=[
            dict(homeAway='away',team=dict(id='10',abbreviation=a),score=sa),
            dict(homeAway='home',team=dict(id='14',abbreviation=b),score=sb)],
            status=dict(type=dict(state=state,completed=state=='post',shortDetail='Final' if state=='post' else 'Scheduled')))])
    upcoming=ev('1001','HOU','MIA')
    final=ev('1002','HOU','MIA','post',101,98, today.isoformat()+'T02:00:00Z')
    page=browser.new_page(viewport={'width':width,'height':900},accept_downloads=True)
    page.set_default_timeout(12000)
    page.route('https://**',lambda r:r.abort())
    headers={'access-control-allow-origin':'*'}
    page.route('https://site.api.espn.com/**/scoreboard?*',lambda r:r.fulfill(json={'events':[upcoming,final]},headers=headers))
    page.route('https://site.api.espn.com/**/schedule?*',lambda r:r.fulfill(json={'events':[upcoming,final]},headers=headers))
    def summary(route):
        a=upcoming['competitions'][0]['competitors']
        sides=[dict(x,linescores=[dict(value=24),dict(value=25)]) for x in a]
        route.fulfill(json={'header':{'id':'1001','competitions':[{'competitors':sides}]},'leaders':[],'injuries':[]},headers=headers)
    page.route('https://site.api.espn.com/**/summary?event=*',summary)
    errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
    def visit(v,extra='',league='NBA'):
        page.goto(root+'sports-studio.html?view='+v+'&league='+league+extra,wait_until='domcontentloaded')
        page.locator('.ss-hero h1').wait_for()
        assert page.evaluate('document.documentElement.scrollWidth')<=width,(v,width,page.evaluate('document.documentElement.scrollWidth'))
    visit('home')
    expect(page.locator('.ss-tile')).to_have_count(12)
    assert page.locator('.ss-tile').first.get_attribute('href').startswith('./sports-studio.html?view=prime')
    visit('prime','&game=1001&day='+tomorrow)
    expect(page.get_by_role('table',name='Cumulative game scores')).to_be_visible()
    expect(page.get_by_role('table',name='Season matchup')).to_be_visible()
    page.get_by_role('button',name='HOU',exact=True).click()
    expect(page.get_by_text('Pick saved on this device.')).to_be_visible()
    visit('picks')
    expect(page.get_by_role('table',name='Saved predictions')).to_contain_text('HOU')
    visit('playoff')
    opt=page.get_by_label('Outcome HOU at MIA')
    opt.select_option('HOU')
    assert '1 selected outcomes' in page.locator('#ss-content').inner_text()
    expect(page.get_by_role('table', name='Western Conference scenario standings')).to_contain_text('Direct playoff')
    expect(page.get_by_role('table', name='Eastern Conference scenario standings')).to_contain_text('Play-in')
    visit('draft')
    page.get_by_label('Find prospect').fill('Tyran Stokes')
    expect(page.get_by_role('table',name='Draft stock')).to_contain_text('Tyran Stokes')
    page.get_by_role('button',name='Watch',exact=True).click()
    page.get_by_label('Stock filter').select_option('watch')
    expect(page.get_by_role('table',name='Draft stock')).to_contain_text('Tyran Stokes')
    visit('trades')
    expect(page.get_by_text('Transaction tracker',exact=True)).to_be_visible()
    visit('rivalry')
    page.get_by_label('First franchise').select_option('HOU')
    page.get_by_label('Second franchise').select_option('MIA')
    page.get_by_role('button',name='Load rivalry').click()
    expect(page.get_by_text('1 completed meetings',exact=False)).to_be_visible()
    visit('franchise')
    page.get_by_label('Dynasty team').select_option('HOU')
    page.get_by_label('Simulated seasons').select_option('2')
    page.get_by_label('Season 1 strategy').select_option('develop')
    page.get_by_role('button',name='Run dynasty simulation').click()
    expect(page.get_by_role('table',name='Dynasty results')).to_contain_text('Develop young talent')
    expect(page.get_by_role('table',name='Simulated postseason bracket')).to_contain_text('Championship')
    page.get_by_label('Inspect simulated season').select_option('2')
    expect(page.get_by_role('heading',name='Season 2 · postseason bracket')).to_be_visible()
    assert page.evaluate('document.documentElement.scrollWidth')<=width
    page.get_by_role('button',name='Save simulation setup').click()
    expect(page.get_by_text('Simulation setup saved on this device.')).to_be_visible()
    if width>=1000:
        with page.expect_download() as event:
            page.get_by_role('button',name='Export simulation').click()
        assert event.value.suggested_filename.endswith('-dynasty.json')
    page.get_by_label('Custom franchise name').fill('Fixture Franchise')
    page.get_by_role('button',name='Save dynasty plan').click()
    expect(page.get_by_text('Plan saved on this device.')).to_be_visible()
    visit('franchise')
    expect(page.get_by_label('Custom franchise name')).to_have_value('Fixture Franchise')
    visit('whatif')
    expect(page.get_by_role('table',name='Hypothetical championship outcomes')).to_be_visible()
    visit('media')
    expect(page.locator('.ss-media-card')).to_have_count(3)
    expect(page.locator('.ss-media-card[href$="/the-art-of-the-comeback"]')).to_have_count(1)
    visit('fan')
    expect(page.get_by_role('heading',name='The Full Scope Hall of Fame')).to_be_visible()
    visit('cards')
    expect(page.locator('canvas')).to_be_visible()
    if width>=1000:
        with page.expect_download() as event:
            page.get_by_role('button',name='Download PNG').click()
        assert event.value.suggested_filename.endswith('.png')
    visit('personal')
    page.get_by_role('button',name='Follow',exact=True).first.click()
    expect(page.get_by_text('Preferences saved.')).to_be_visible()
    visit('playoff',league='NFL')
    expect(page.get_by_role('table',name='American Football Conference scenario standings')).to_contain_text('Division lead')
    expect(page.get_by_role('table',name='National Football Conference scenario standings')).to_contain_text('Wild card')
    visit('franchise',league='NFL')
    page.get_by_label('Dynasty team').select_option('DAL')
    page.get_by_label('Simulated seasons').select_option('1')
    page.get_by_role('button',name='Run dynasty simulation').click()
    expect(page.get_by_role('table',name='Dynasty results')).to_be_visible()
    expect(page.get_by_role('table',name='Simulated postseason bracket')).to_contain_text('Divisional round')
    assert page.get_by_role('table',name='Simulated postseason bracket').locator('tbody tr').count()==13
    assert page.evaluate('document.documentElement.scrollWidth')<=width
    assert not errors,errors
    page.close()
    print('PASS studio game data, scenarios, draft watch, picks, planning, history, media, fan, share and mobile',width,flush=True)

if __name__=='__main__':
    server=ThreadingHTTPServer(('127.0.0.1',0),SimpleHTTPRequestHandler)
    threading.Thread(target=server.serve_forever,daemon=True).start()
    with sync_playwright() as pw:
        browser=pw.chromium.launch(executable_path=os.getenv('CHROMIUM_PATH'))
        for width in (390,1440):check(browser,f'http://127.0.0.1:{server.server_port}/',width)
        browser.close()
    server.shutdown()
