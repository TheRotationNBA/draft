from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler
import threading, pathlib
from playwright.sync_api import sync_playwright

server=ThreadingHTTPServer(('127.0.0.1',0),SimpleHTTPRequestHandler)
threading.Thread(target=server.serve_forever,daemon=True).start()
base=f'http://127.0.0.1:{server.server_port}/'
with sync_playwright() as p:
    browser=p.chromium.launch(headless=True)
    for width,height in [(390,844),(1440,1000)]:
        ctx=browser.new_context(viewport={'width':width,'height':height},reduced_motion='reduce',accept_downloads=True)
        page=ctx.new_page();errors=[];external=[]
        page.on('pageerror',lambda e:errors.append(str(e)))
        page.on('dialog',lambda d:d.accept())
        def route(r):
            if r.request.url.startswith(base):r.continue_()
            else:external.append(r.request.url);r.abort()
        page.route('**/*',route)
        page.goto(base+'scope-fan-journal.html',wait_until='networkidle')
        assert page.get_by_role('heading',name='Fan Memory Journal').is_visible()
        assert page.evaluate('document.documentElement.scrollWidth <= innerWidth')
        assert page.evaluate("getComputedStyle(document.documentElement).scrollBehavior")=='auto'
        def fill(id,value):page.locator('#'+id).fill(value)
        def click(id):page.locator('#'+id).click()
        fill('sports-title','My first NBA outing');fill('sports-date','2025-12-20');fill('sports-venue','Private venue');fill('sports-result','Personal score 100-99');fill('sports-note','Private sports note');fill('sports-tags','family, trip');page.locator('#sports-favorite').check();click('sports-submit')
        assert 'My first NBA outing' in page.locator('#sports-list').inner_text()
        fill('sports-search','notfound');assert 'No entries' in page.locator('#sports-list').inner_text();fill('sports-search','')
        page.locator('#sports-list').get_by_role('button',name='Edit',exact=True).click();fill('sports-result','Revised personal result');click('sports-submit')
        assert 'Revised personal result' in page.locator('#sports-list').inner_text()
        for date,rating,rewatch in [('2025-12-21','4',False),('2025-12-23','2',True)]:
            fill('films-title','My movie');fill('films-date',date);page.locator('#films-rating').select_option(rating);fill('films-note','Private film note');fill('films-tags','family')
            if rewatch:page.locator('#films-rewatch').check()
            else:page.locator('#films-favorite').check()
            click('films-submit')
        assert page.locator('#films-list article').count()==2
        assert page.locator('#moments-list article').count()==2
        page.locator('#moments-tag').select_option('family')
        with page.expect_download() as d:click('moments-export')
        txt=pathlib.Path(d.value.path()).read_text()
        assert 'My movie' in txt and 'My first NBA outing' in txt and 'Private film note' not in txt and 'Private venue' not in txt
        page.locator('#moments-notes').check()
        with page.expect_download() as d:click('moments-export')
        assert 'Private film note' in pathlib.Path(d.value.path()).read_text()
        fill('collection-title','=My physical card');fill('collection-date','2025-12-22');fill('collection-quantity','2');fill('collection-location','Private shelf');fill('collection-note','Private provenance');click('collection-submit')
        assert '2 physical item(s)' in page.locator('#collection-total').inner_text()
        with page.expect_download() as d:click('collection-export')
        csv=pathlib.Path(d.value.path()).read_text()
        assert "'=My physical card" in csv and 'Private shelf' not in csv
        page.locator('#collection-private').check()
        with page.expect_download() as d:click('collection-export')
        assert 'Private shelf' in pathlib.Path(d.value.path()).read_text()
        page.locator('#year-select').select_option('2025')
        metrics=page.locator('#year-metrics').inner_text()
        assert '3.00/5' in metrics and 'Physical items acquired' in metrics
        with page.expect_download() as d:click('year-export')
        txt=pathlib.Path(d.value.path()).read_text()
        assert 'Sports outings/viewings: 1' in txt and 'Film viewings: 2' in txt and 'Physical items acquired with a recorded date in this year: 2' in txt
        page.reload(wait_until='networkidle')
        assert page.locator('#sports-list article').count()==1 and page.locator('#films-list article').count()==2 and page.locator('#collection-list article').count()==1
        page.locator('#moments-list article').first.get_by_role('button',name='Remove favorite',exact=True).click()
        assert page.locator('#moments-list article').count()==1 and page.locator('#films-list article').count()==2
        page.locator('#collection-list').get_by_role('button',name='Edit',exact=True).click();fill('collection-quantity','3');click('collection-submit')
        assert '3 physical item(s)' in page.locator('#collection-total').inner_text()
        page.locator('#collection-list').get_by_role('button',name='Delete',exact=True).click();assert page.locator('#collection-list article').count()==0
        with page.expect_download() as d:click('backup')
        assert 'Private sports note' in pathlib.Path(d.value.path()).read_text()
        click('clear')
        assert page.locator('#sports-list article').count()==0 and page.locator('#films-list article').count()==0
        assert not errors,errors
        assert not external,external
        assert page.evaluate('document.documentElement.scrollWidth <= innerWidth')
        ctx.close();print(f'Fan Journal {width}px: sports/film CRUD, private timeline and export, actual-year recap, physical inventory/CSV, persistence, archive deletion and reduced motion passed.')
    browser.close()
server.shutdown()
