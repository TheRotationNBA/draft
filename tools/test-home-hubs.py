"""Exercise the real homepage navigation at phone and desktop widths."""
import os, threading
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from playwright.sync_api import sync_playwright

def check(browser, root, width):
    page = browser.new_page(viewport={'width': width, 'height': 900}, has_touch=width < 600)
    page.route('https://**', lambda r: r.abort())
    errors = []
    page.on('pageerror', lambda e: errors.append(str(e)))
    page.goto(root+'football.html#home')
    page.locator('#scopeHubs').wait_for()
    cards=page.locator('.scopeHubCard')
    assert cards.count()==4
    assert cards.locator('strong').all_text_contents()==['Competition Center','GM Universe','Our GM','Community']
    assert cards.locator('small').all_text_contents()==['Games & rankings','Career & franchise modes','Fantasy leagues','Members & challenges']
    assert page.locator('.scopeHubPanel:visible').count()==0
    assert page.locator('#home > .nrShelf').is_hidden()
    assert page.locator('#home > .scopeQuotes').count()==0
    assert page.locator('#home > #scopeCompetition').count()==0
    assert page.locator('#home > #fantasyLeagues').count()==0
    assert page.locator('#home > .gm').count()==0
    assert page.locator('#scopeHubs').evaluate('(e)=>e.getBoundingClientRect().right<=innerWidth && e.scrollWidth<=e.clientWidth+1')
    keys=['competition','gm-universe','our-gm','community']
    for key in keys:
        card=page.locator('#hubCard-'+key)
        card.click()
        panel=page.locator('#hubPanel-'+key)
        assert panel.is_visible()
        assert card.get_attribute('aria-expanded')=='true'
        assert page.locator('.scopeHubPanel:visible').count()==1
        assert panel.evaluate('(e)=>e.scrollWidth<=e.clientWidth+1'), key
        assert 'hub='+key in page.url
    community=page.locator('#hubPanel-community')
    assert community.get_by_role('button',name='Head-to-Head',exact=True).is_visible()
    assert community.get_by_role('link',name='Friends & Challenges',exact=True).is_visible()
    assert page.locator('#scopeHubs a[href*="playbook.html?view="]').count()==29
    assert page.locator('#movieStrip a[href*="playbook.html?view="]').count()==6
    assert page.locator('#movieStrip .movieQuotes button').count()==1
    assert page.locator('#scopeHubs .movieQuotes').count()==0
    page.reload()
    assert page.locator('#hubPanel-community').is_visible()
    page.get_by_role('button',name='Close Community',exact=True).click()
    assert page.locator('.scopeHubPanel:visible').count()==0 and 'hub=' not in page.url
    page.locator('#hubCard-competition').click()
    comp=page.locator('#hubPanel-competition')
    assert comp.get_by_role('button',name='Daily Challenge',exact=True).is_visible()
    assert comp.locator('.quoteCard').count()==2
    assert comp.get_by_role('link',name='NBA trivia',exact=True).is_visible()
    comp.get_by_role('button',name='Daily Challenge',exact=True).click()
    page.locator('#scDialog[open]').wait_for()
    page.locator('#scDialog').get_by_role('button',name='Close ×',exact=True).click()
    page.locator('#hubCard-gm-universe').click()
    gm=page.locator('#hubPanel-gm-universe')
    assert gm.get_by_role('button',name='GM Legacy Mode',exact=True).is_visible()
    assert gm.get_by_role('link',name='NBA rebuild',exact=True).is_visible()
    assert gm.get_by_role('link',name='Franchise Takeover',exact=True).is_visible()
    gm.get_by_role('button',name='GM Legacy Mode',exact=True).click()
    page.locator('#scDialog[open]').wait_for()
    page.locator('#scDialog').get_by_role('button',name='Close ×',exact=True).click()
    page.locator('#home [data-fantasy]').click()
    our=page.locator('#hubPanel-our-gm')
    assert our.is_visible()
    assert our.get_by_role('link',name='Fantasy Basketball →',exact=True).is_visible()
    assert our.get_by_role('link',name='Fantasy Football →',exact=True).is_visible()
    assert our.locator('#myGMdoor').is_visible()
    assert page.locator('.scopeHubPanel:visible').count()==1
    assert page.locator('#home #magazines').is_visible()
    assert page.locator('#home #endCredit').is_visible()
    assert page.locator('#scopeHubs').evaluate('(e)=>e.getBoundingClientRect().right<=innerWidth && e.scrollWidth<=e.clientWidth+1')
    assert not errors,errors
    page.close()
    print('PASS homepage four hubs, 35 Playbook links, original competition/rebuild/fantasy handlers, direct links, single-panel layout:',width)

if __name__=='__main__':
    server=ThreadingHTTPServer(('127.0.0.1',0),SimpleHTTPRequestHandler)
    threading.Thread(target=server.serve_forever,daemon=True).start()
    with sync_playwright() as pw:
        browser=pw.chromium.launch(executable_path=os.getenv('CHROMIUM_PATH'))
        for width in (320,390,1440):check(browser,f'http://127.0.0.1:{server.server_port}/',width)
        browser.close()
    server.shutdown()
