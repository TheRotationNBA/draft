"""Integrated real browser test for newly wired public experiences; synthetic ESPN game only."""
from datetime import datetime, timedelta, timezone
from zoneinfo import ZoneInfo
from pathlib import Path
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
import threading, json, tempfile
from playwright.sync_api import sync_playwright, expect

class Quiet(SimpleHTTPRequestHandler):
    def log_message(self,*args): pass

def check(browser,root,width):
    ctx=browser.new_context(viewport={'width':width,'height':900},accept_downloads=True,service_workers='block');p=ctx.new_page();p.set_default_timeout(12000)
    errors=[];p.on('pageerror',lambda e:errors.append(str(e)))
    tomorrow=datetime.now(ZoneInfo('America/New_York')).date()+timedelta(days=1)
    kickoff=datetime(tomorrow.year,tomorrow.month,tomorrow.day,15,tzinfo=ZoneInfo('America/New_York')).astimezone(timezone.utc).isoformat().replace('+00:00','Z')
    final=[False]
    def espn(route):
        if 'scoreboard?dates='+tomorrow.strftime('%Y%m%d') not in route.request.url: return route.abort()
        stat={'state':'post','name':'STATUS_FINAL','completed':True,'detail':'Final'} if final[0] else {'state':'pre','name':'STATUS_SCHEDULED','completed':False,'detail':'Scheduled'}
        a={'homeAway':'home','team':{'id':'1','displayName':'Fixture Home'},'score':'31','winner':True} if final[0] else {'homeAway':'home','team':{'id':'1','displayName':'Fixture Home'}}
        b={'homeAway':'away','team':{'id':'2','displayName':'Fixture Away'},'score':'10','winner':False} if final[0] else {'homeAway':'away','team':{'id':'2','displayName':'Fixture Away'}}
        route.fulfill(status=200,content_type='application/json',body=json.dumps({'events':[{'id':'999000001','date':kickoff,'competitions':[{'status':{'type':stat},'competitors':[a,b]}]}]}),headers={'Access-Control-Allow-Origin':'*'})
    p.route('https://**',lambda r:r.abort())
    p.route('https://site.api.espn.com/**/scoreboard?**',espn)
    def go(path):
        p.goto(root+path,wait_until='domcontentloaded')
    def fit():
        assert p.evaluate('document.documentElement.scrollWidth')<=width, (width,p.url,p.evaluate('document.documentElement.scrollWidth'))
    for path in ['gm-lab.html?view=daily&sport=NBA','gm-lab.html?view=daily&sport=NFL']:
        go(path);expect(p.get_by_role('heading',name='Daily GM Challenge',exact=False)).to_be_visible()
        for n in ['Draft decision','Trade decision','Rebuild decision']:p.get_by_label(n,exact=True).select_option('0-2' if n.startswith('Draft') else '1-2' if n.startswith('Trade') else '2-2')
        p.get_by_role('button',name='Check budget').click();expect(p.get_by_text('Legal plan',exact=False)).to_be_visible();p.get_by_role('button',name='Lock GM decisions').click();expect(p.get_by_role('heading',name='Your local result:',exact=False)).to_be_visible();p.reload(wait_until='domcontentloaded');expect(p.get_by_role('heading',name='Your local result:',exact=False)).to_be_visible();fit()
    for sport in ['NBA','NFL']:
        go('gm-lab.html?view=whatif&sport='+sport);expect(p.get_by_role('heading',name='What If Lab',exact=False)).to_be_visible();assert p.locator('a',has_text='Primary source').count()>=4; p.locator('.gm-card button').nth(1).click();expect(p.get_by_role('heading',name='Hypothetical alternate')).to_be_visible();fit()
    go('fan-lab.html?view=compare&league=NBA');expect(p.get_by_role('heading',name='Choose two players')).to_be_visible();p.wait_for_function("document.querySelector('#fl-content select[aria-label=\"Player one\"]').options.length>50");expect(p.get_by_role('heading',name='Career by season')).to_be_visible();p.get_by_role('button',name='NFL',exact=True).click();expect(p.get_by_role('heading',name='Choose two players')).to_be_visible();p.wait_for_function("document.querySelector('#fl-content select[aria-label=\"Player one\"]').options.length>100");fit()
    go('fan-lab.html?view=predict&league=NFL');expect(p.get_by_role('heading',name='Game predictions')).to_be_visible();p.get_by_role('button',name='Next day').click();expect(p.get_by_role('button',name='Pick Fixture Home')).to_be_visible();p.get_by_role('button',name='Pick Fixture Home').click();expect(p.get_by_text('Saved choice: Fixture Home',exact=False)).to_be_visible();final[0]=True;p.get_by_role('button',name='Verify saved game results').click();expect(p.locator('td',has_text='correct')).to_be_visible();expect(p.get_by_text('100%',exact=True).first).to_be_visible();p.get_by_role('button',name='Save forecast').click();expect(p.get_by_role('heading',name='Recent forecasts')).to_be_visible();fit()
    go('movie-matchups.html');expect(p.get_by_role('heading',name='Film bracket')).to_be_visible();br=p.locator('section').filter(has=p.get_by_role('heading',name='Film bracket',exact=True));
    for _ in range(7):br.locator('.choices button').first.click()
    expect(br.locator('.win')).to_be_visible();p.get_by_role('button',name='Add to ranking').click();expect(p.locator('.rank-list li')).to_have_count(1);p.get_by_role('button',name='Start challenge').click();q=p.locator('section').filter(has=p.get_by_role('heading',name='Cast & director challenge',exact=True));q.locator('.choices button').first.click();expect(q.get_by_role('button',name='Next question')).to_be_visible();fit()
    go('scope-passport.html');expect(p.get_by_role('heading',name='Your passport stamps')).to_be_visible();expect(p.locator('.badge.unlocked',has_text='Bracket champion')).to_be_visible();expect(p.locator('.badge.unlocked',has_text='Front office')).to_be_visible();expect(p.locator('.badge.unlocked',has_text='Fan forecaster')).to_be_visible();
    with p.expect_download() as dl:p.get_by_role('button',name='Download card PNG').click()
    assert dl.value.suggested_filename=='full-scope-passport.png';fit()
    go('nick-debates.html');expect(p.locator('.nd-card').first).to_be_visible();assert p.locator('.nd-card').count()>1;p.locator('.nd-card').first.get_by_role('radio').first.check();p.reload(wait_until='domcontentloaded');expect(p.locator('.nd-card').first.get_by_role('radio').first).to_be_checked();p.locator('.nd-card').first.get_by_role('button',name='Clear this response').click();expect(p.locator('.nd-card').first.get_by_role('radio').first).not_to_be_checked();fit()
    for path in ['index.html?sport=basketball#mock','football.html#draft']:
        go(path);popup=p.locator('#scopePopup[open] #scopeLater');
        if popup.count():popup.click()
        group=p.locator('.scope-sim-mode:visible').first;expect(group).to_be_visible();expect(group.get_by_role('button',name='Advanced')).to_have_attribute('aria-pressed','true');group.get_by_role('button',name='Quick Play').click();assert p.locator('body').get_attribute('data-scope-sim-mode')=='quick';group.get_by_role('button',name='Advanced').click();assert p.locator('body').get_attribute('data-scope-sim-mode')=='advanced';fit()
    assert not errors,errors
    ctx.close();print('PASS integrated new GM, what-if, comparison, prediction, movie, passport PNG, debate and Quick Play',width,flush=True)

if __name__=='__main__':
    server=ThreadingHTTPServer(('127.0.0.1',0),Quiet);threading.Thread(target=server.serve_forever,daemon=True).start()
    with sync_playwright() as pw:
        browser=pw.chromium.launch()
        for w in [320,390,1440]:check(browser,f'http://127.0.0.1:{server.server_port}/',w)
        browser.close()
    server.shutdown()
