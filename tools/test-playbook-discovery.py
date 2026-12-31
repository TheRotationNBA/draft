"""Real Chromium checks for the Playbook discovery panel, no live writes."""
import os, threading
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from playwright.sync_api import sync_playwright

def test(browser, root, width):
    page=browser.new_page(viewport={'width':width,'height':900},has_touch=width<600)
    errors=[]
    page.on('pageerror',lambda err: errors.append(str(err)))
    page.route('https://**',lambda route:route.abort())
    page.goto(root+'playbook.html')
    page.locator('#workspace h2').wait_for()
    page.get_by_role('button',name='Take control of San Antonio Spurs').wait_for()
    assert page.locator('.hero-games img').count()==2
    assert page.locator('.hero-games img').evaluate_all('(imgs)=>imgs.every(i=>i.complete&&i.naturalWidth>0)')
    assert page.locator('.hero-games a').nth(0).get_attribute('href').endswith('?quotes=NBA#home')
    assert page.locator('.hero-games a').nth(1).get_attribute('href').endswith('?quotes=NFL#home')
    assert page.locator('#discoverResults').is_hidden()
    page.get_by_role('button',name='All experiences',exact=True).click()
    assert page.locator('.discover-result').count()==35
    field=page.get_by_role('searchbox',name='Search Playbook experiences')
    field.fill('historical redraft')
    assert page.locator('.discover-result').count()==1
    page.get_by_role('button',name='Save Historical Redraft',exact=True).click()
    page.get_by_role('button',name='Open Historical Redraft',exact=True).click()
    page.locator('#workspace h2').filter(has_text='Historical Redraft').wait_for()
    assert page.locator('#discoverResults').is_hidden()
    page.reload()
    assert page.locator('#discoverPin').get_attribute('aria-pressed')=='true'
    page.get_by_role('button',name='Saved (1)',exact=True).click()
    assert page.locator('.discover-result').count()==1
    page.get_by_role('button',name='Remove saved Historical Redraft',exact=True).click()
    assert page.locator('.discover-result').count()==0
    page.get_by_role('button',name='Recent',exact=True).click()
    assert page.locator('.discover-result').count()>=2
    field.fill('nonexistent-game-123')
    assert page.get_by_text('No matching experiences. Try another search.').is_visible()
    field.press('Escape')
    assert page.locator('#discoverResults').is_hidden()
    page.locator('#sections').get_by_role('button',name='End Credit Takes',exact=True).click()
    page.locator('.cinema-launch').wait_for()
    assert page.locator('.cinema-launch').get_attribute('href')==root+'football.html?movies=1&quotes=Movies#home'
    page.wait_for_function("document.querySelector('.cinema-launch img')?.naturalWidth > 0")
    page.locator('#sections').get_by_role('button',name='Fan Arena',exact=True).click()
    assert page.locator('.cinema-launch').count()==0
    field.fill('draft')
    assert page.locator('.discover-result').count()>=2
    assert page.evaluate('document.documentElement.scrollWidth')<=width
    assert not errors, errors
    # Dream Cast reload, mobile select controls and genre filter.
    page.goto(root+'playbook.html?view=Build%20Your%20Dream%20Cast')
    lead=page.locator('#workspace select').nth(1)
    lead.wait_for()
    def candidates():
        return lead.locator('option').evaluate_all('(opts)=>opts.map(o=>o.value).filter(Boolean)')
    initial=candidates()
    assert len(initial)==30 and len(set(initial))==30
    assert page.locator('#workspace select').nth(0).locator('option').count()==23
    assert page.get_by_text('534 performers',exact=True).is_visible()
    page.reload()
    lead.wait_for()
    assert len(set(candidates())-set(initial))>=10
    selected=candidates()[0]
    lead.select_option(selected)
    assert lead.input_value()==selected
    assert selected not in page.locator('#workspace select').nth(2).locator('option').evaluate_all('(opts)=>opts.map(o=>o.value)')
    page.get_by_role('button',name='Shuffle casting choices',exact=True).click()
    assert lead.input_value()==selected
    page.locator('#workspace select').nth(0).select_option('Horror')
    assert lead.input_value()==selected
    search=page.get_by_role('searchbox',name='Search all actors and actresses')
    search.fill('Meryl Streep')
    assert lead.input_value()==selected
    assert page.locator('#workspace select').nth(2).locator('option').count() in (1,2)
    page.get_by_role('button',name='Clear cast',exact=True).click()
    assert lead.input_value()==''
    assert page.evaluate('document.documentElement.scrollWidth')<=width
    assert not errors, errors
    # Historical Redraft: both year dropdowns, late-round star, persisted draft.
    page.goto(root+'playbook.html?view=Historical%20Redraft')
    sport=page.locator('#workspace select').nth(0)
    year=page.locator('#workspace select').nth(1)
    year.wait_for()
    assert year.locator('option').count()==43
    sport.select_option('NFL')
    assert year.locator('option').count()==47
    year.select_option('2000')
    page.get_by_role('button',name='Start redraft',exact=True).click()
    page.get_by_role('searchbox',name='Find a historical player').fill('Tom Brady')
    row=page.locator('#workspace .listrow').filter(has_text='Tom Brady')
    assert row.count()==1 and 'Originally #199' in row.inner_text()
    row.get_by_role('button',name='Draft',exact=True).click()
    assert page.get_by_text('#1 · Tom Brady',exact=True).is_visible()
    page.reload()
    assert page.get_by_text('#1 · Tom Brady',exact=True).is_visible()
    assert page.evaluate('document.documentElement.scrollWidth')<=width
    page.get_by_role('button',name='New redraft',exact=True).click()
    sport.select_option('NBA')
    year.select_option('1984')
    page.get_by_role('button',name='Start redraft',exact=True).click()
    page.get_by_role('searchbox',name='Find a historical player').fill('Michael Jordan')
    row=page.locator('#workspace .listrow').filter(has_text='Michael Jordan')
    assert row.count()==1 and 'Originally #3' in row.inner_text()
    row.get_by_role('button',name='Draft',exact=True).click()
    assert page.get_by_text('#1 · Michael Jordan',exact=True).is_visible()
    assert page.evaluate('document.documentElement.scrollWidth')<=width
    assert not errors, errors
    page.get_by_role('button',name='New redraft',exact=True).click()
    sport.select_option('NFL')
    year.select_option('2026')
    assert page.get_by_text('Draft-day practice: no career grades yet.',exact=False).is_visible()
    page.get_by_role('button',name='Start redraft',exact=True).click()
    assert page.get_by_text('2026 draft-day practice:',exact=False).is_visible()
    assert page.get_by_role('button',name='Draft',exact=True).count()==40
    page.get_by_role('button',name='Show more players',exact=True).click()
    assert page.get_by_role('button',name='Draft',exact=True).count()==80
    page.get_by_role('searchbox',name='Find a historical player').fill('Red Murdock')
    assert 'Originally #257' in page.locator('#workspace .listrow').filter(has_text='Red Murdock').inner_text()
    assert page.evaluate('document.documentElement.scrollWidth')<=width
    page.close()
    print('PASS discovery, all 35 links, search, favorites persistence, recents, mobile artwork, cinema placement:',width)

if __name__=='__main__':
    server=ThreadingHTTPServer(('127.0.0.1',0),SimpleHTTPRequestHandler)
    threading.Thread(target=server.serve_forever,daemon=True).start()
    with sync_playwright() as pw:
        browser=pw.chromium.launch(executable_path=os.getenv('CHROMIUM_PATH'))
        for width in (320,390,1440):test(browser,f'http://127.0.0.1:{server.server_port}/',width)
        browser.close()
    server.shutdown()
