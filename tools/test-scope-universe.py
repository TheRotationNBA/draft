"""New Universe routes, device-local state, accessibility and public GameDay fixture."""
import os, threading
from datetime import datetime, timedelta, timezone
from zoneinfo import ZoneInfo
from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler
from playwright.sync_api import sync_playwright, expect

def run(browser,base,width):
    page=browser.new_page(viewport={'width':width,'height':880}, reduced_motion='reduce')
    page.set_default_timeout(9000)
    page.route('https://**',lambda r:r.abort())
    errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
    def visit(view,league='NBA'):
        page.goto(base+'scope-universe.html?view='+view+'&league='+league,wait_until='domcontentloaded')
        expect(page.locator('.un-hero h1')).to_be_visible()
        assert page.evaluate('document.documentElement.scrollWidth')<=width,(view,width,page.evaluate('document.documentElement.scrollWidth'),page.evaluate("[...document.querySelectorAll('body *')].filter(e=>e.getBoundingClientRect().right>innerWidth+2 && !e.closest('.un-scroll,.un-table,.un-tabs')).slice(0,12).map(e=>[e.tagName,e.className,Math.round(e.getBoundingClientRect().right)])"))
    visit('home')
    expect(page.get_by_role('link',name='Legends Vault',exact=False).first).to_be_visible()
    for league,person in [('NBA','Tim Duncan'),('NFL','Troy Aikman')]:
        visit('vault',league)
        expect(page.get_by_role('heading',name=person,exact=True).first).to_be_visible()
        expect(page.locator('.un-player img').first).to_have_js_property('complete',True)
        card=page.locator('.un-player').filter(has=page.get_by_role('heading',name=person,exact=True))
        card.get_by_role('button',name='Add to lineup').click()
        expect(page.get_by_text('1 / '+('5' if league=='NBA' else '11')+' lineup spots',exact=False)).to_be_visible()
        visit('daily',league)
        for n in range(3):page.locator('.un-answers').nth(n).get_by_role('button').first.click()
        expect(page.get_by_text('New card unlocked:',exact=False)).to_be_visible()
        page.reload(wait_until='domcontentloaded');expect(page.get_by_role('link',name='View your collection')).to_be_visible()
        assert page.locator('.un-answers button:not([disabled])').count()==0
        visit('vault',league);page.get_by_role('button',name='Collected only').click()
        expect(page.locator('.un-player')).to_have_count(1)
        visit('owner',league)
        page.get_by_label('Franchise name').fill('Tides');page.get_by_label('Home city').fill('Test City')
        page.get_by_role('button',name='Create franchise').click()
        page.get_by_role('button',name='Draft prospect',exact=True).first.click()
        expect(page.get_by_text('1 / '+('5' if league=='NBA' else '8')+' picks',exact=False)).to_be_visible()
        visit('owner',league)
        expect(page.get_by_role('button',name='Remove prospect',exact=True)).to_have_count(1)
        page.get_by_label('Roster talent').fill('99')
        expect(page.get_by_role('button',name='Simulate season 1')).to_be_disabled()
        page.get_by_label('Roster talent').fill('40')
        page.get_by_role('button',name='Simulate season 1').click()
        expect(page.get_by_role('table',name='Expansion results')).to_contain_text('(1 picks)')
        visit('owner',league);expect(page.get_by_role('button',name='Simulate season 2')).to_be_visible()
        expect(page.get_by_role('table',name='Retained draft prospects')).to_contain_text('1')
        expect(page.get_by_text('1 retained prospect')).to_be_visible()
        page.get_by_role('button',name='Simulate season 2').click()
        expect(page.get_by_role('table',name='Expansion results')).to_contain_text('(1 prospect)')
        visit('owner',league);expect(page.get_by_role('button',name='Simulate season 3')).to_be_visible()
        expect(page.get_by_role('table',name='Retained draft prospects')).to_be_visible()
    visit('editorial');page.get_by_label('League',exact=True).select_option('NBA')
    expect(page.get_by_role('heading',name='The Art of the Comeback')).to_be_visible()
    page.locator('.un-article').first.get_by_role('button',name='Save article').click()
    page.get_by_role('button',name='Saved articles').click()
    expect(page.locator('.un-article')).to_have_count(1)
    visit('cinema')
    expect(page.get_by_role('heading',name='Studio-announced release calendar')).to_be_visible()
    page.get_by_label('Release period').select_option('all')
    page.get_by_label('Release type').select_option('streaming')
    expect(page.get_by_role('heading',name='Painter',exact=True)).to_be_visible()
    page.get_by_label('Release type').select_option('all')
    page.get_by_label('Release studio').select_option('Paramount Pictures')
    expect(page.get_by_role('heading',name='Children of Blood and Bone',exact=True)).to_be_visible()
    expect(page.get_by_role('heading',name='Painter',exact=True)).to_have_count(0)
    page.get_by_label('Release studio').select_option('all')
    page.get_by_label('Search release titles').fill('Shrek')
    shrek=page.locator('.un-card').filter(has=page.get_by_role('heading',name='Shrek 5',exact=True)).filter(has=page.get_by_role('link',name='Studio announcement'))
    expect(shrek.get_by_text('June 2027 (day not announced)')).to_be_visible()
    shrek.get_by_role('button',name='Save to watchlist').click()
    expect(shrek.get_by_role('button',name='On your watchlist')).to_be_disabled()
    saved=page.locator('.un-card').filter(has=page.get_by_role('heading',name='Shrek 5',exact=True)).filter(has=page.get_by_role('button',name='Remove',exact=True))
    expect(saved.get_by_text('No date',exact=True)).to_be_visible()
    saved.get_by_role('button',name='Remove',exact=True).click()
    expect(shrek.get_by_role('button',name='Save to watchlist')).to_be_enabled()
    page.get_by_label('Search release titles').fill('')
    page.get_by_label('Movie or show').fill('My Original Movie')
    page.get_by_label('Watch date (optional)').fill('2027-01-04')
    page.get_by_role('button',name='Add to watchlist').click()
    expect(page.get_by_role('heading',name='My Original Movie')).to_be_visible()
    page.get_by_role('button',name='Mark watched').click();expect(page.get_by_text('Watched',exact=True)).to_be_visible()
    page.get_by_label('Original project title').fill('Ocean Town')
    page.get_by_role('button',name='Release fictional film').click()
    expect(page.get_by_role('table',name='Fictional film results')).to_contain_text('Ocean Town')
    visit('cinema');expect(page.get_by_text('Watched',exact=True)).to_be_visible()
    # Existing GameDay route with deterministic, completed match and source-marked starter.
    day=datetime.now(timezone.utc).astimezone(ZoneInfo('America/New_York')).date().isoformat()
    tip=day+'T18:00:00Z'
    a={'homeAway':'away','team':{'id':'10','abbreviation':'HOU'},'score':'101','linescores':[{'value':24}]}
    b={'homeAway':'home','team':{'id':'14','abbreviation':'MIA'},'score':'98','linescores':[{'value':25}]}
    comp={'date':tip,'competitors':[a,b],'status':{'type':{'state':'post','completed':True,'shortDetail':'Final'}}}
    headers={'access-control-allow-origin':'*'}
    page.route('https://site.api.espn.com/**/scoreboard?*',lambda r:r.fulfill(json={'events':[{'id':'1002','date':tip,'competitions':[comp]}]},headers=headers))
    page.route('https://site.api.espn.com/**/summary?event=*',lambda r:r.fulfill(json={'header':{'id':'1002','competitions':[comp]},'leaders':[],'injuries':[],'boxscore':{'players':[{'team':{'id':'10','abbreviation':'HOU'},'statistics':[{'athletes':[{'athlete':{'displayName':'Fixture Starter','position':{'abbreviation':'G'}},'starter':True}]}]}]}},headers=headers))
    page.goto(base+'sports-studio.html?view=prime&league=NBA&day='+day+'&game=1002',wait_until='domcontentloaded')
    expect(page.get_by_role('table',name='Reported starters')).to_contain_text('Fixture Starter')
    page.get_by_role('button',name='A',exact=True).first.click()
    expect(page.get_by_text('Saved grade: A')).to_be_visible()
    page.get_by_role('button',name='Pause live updates').click()
    expect(page.get_by_text('Automatic updates paused.')).to_be_visible()
    page.get_by_role('button',name='Full box score').click()
    expect(page.get_by_role('dialog',name='Game box score')).to_be_visible()
    page.get_by_role('button',name='Close ×').click()
    assert not errors,errors
    assert page.evaluate('document.documentElement.scrollWidth')<=width
    page.close();print('PASS Universe, both leagues, daily reward, owner simulation, editorial, movie room, GameDay',width,flush=True)
if __name__=='__main__':
    class Quiet(SimpleHTTPRequestHandler):
        def log_message(self,*args):pass
    srv=ThreadingHTTPServer(('127.0.0.1',0),Quiet);threading.Thread(target=srv.serve_forever,daemon=True).start()
    with sync_playwright() as pw:
        b=pw.chromium.launch(executable_path=os.getenv('CHROMIUM_PATH'))
        for w in (320,390,1440):run(b,f'http://127.0.0.1:{srv.server_port}/',w)
        b.close()
    srv.shutdown()
