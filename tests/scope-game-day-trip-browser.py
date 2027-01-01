from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler
import threading, pathlib
from playwright.sync_api import sync_playwright

server=ThreadingHTTPServer(('127.0.0.1',0),SimpleHTTPRequestHandler)
threading.Thread(target=server.serve_forever,daemon=True).start()
base=f'http://127.0.0.1:{server.server_port}/'
with sync_playwright() as p:
    browser=p.chromium.launch(headless=True)
    for width,height in [(390,844),(1440,1000)]:
        ctx=browser.new_context(viewport={'width':width,'height':height},reduced_motion='reduce',accept_downloads=True,service_workers='block')
        page=ctx.new_page();errors=[];external=[]
        page.on('pageerror',lambda e:errors.append(str(e)));page.on('dialog',lambda d:d.accept())
        def route(r):
            if r.request.url.startswith(base):r.continue_()
            else:external.append(r.request.url);r.abort()
        page.route('**/*',route);page.goto(base+'scope-game-day-trip.html',wait_until='networkidle')
        assert page.get_by_role('heading',name='Game-Day Trip Kit').is_visible()
        assert page.evaluate('document.documentElement.scrollWidth <= innerWidth')
        assert page.evaluate("getComputedStyle(document.documentElement).scrollBehavior")=='auto'
        def fill(id,v):page.locator('#'+id).fill(str(v))
        def click(id):page.locator('#'+id).click()
        def dl(id):
            with page.expect_download() as d:click(id)
            return pathlib.Path(d.value.path()).read_text()
        fill('outing-name','Example option A');fill('outing-people',3);fill('outing-ticket',20);fill('outing-fees',5);fill('outing-travel','10.01');fill('outing-food',10);click('outing-submit')
        assert '$115.01' in page.locator('#outing-list').inner_text()
        assert '2 attendee(s) paying one extra cent' in page.locator('#outing-list').inner_text()
        fill('outing-name','Example option B');fill('outing-people',2);fill('outing-ticket',30);click('outing-submit')
        assert page.locator('#outing-list article').count()==2
        page.locator('#outing-list article').first.get_by_role('button',name='Edit',exact=True).click();fill('outing-other',1);click('outing-submit')
        assert '$116.01' in page.locator('#outing-list').inner_text()
        assert 'Example option B' in dl('outing-export')
        click('split-add')
        for i,(name,paid,weight) in enumerate([('A','1.00','1'),('B','0','1'),('C','0','1')],1):
            page.get_by_label(f'Participant {i} Nickname').fill(name)
            page.get_by_label(f'Participant {i} Already paid ($)').fill(paid)
            page.get_by_label(f'Participant {i} Share weight').fill(weight)
        click('split-run')
        assert 'B owes A $0.33' in page.locator('#split-output').inner_text()
        assert 'C owes A $0.33' in dl('split-export')
        fill('season-budget',500);page.get_by_role('button',name='Save budget',exact=True).click()
        fill('season-name','Planned game');fill('season-amount','120.50');page.locator('#season-status').select_option('planned');click('season-submit')
        fill('season-name','Paid game');fill('season-amount',100);page.locator('#season-status').select_option('paid');click('season-submit')
        assert '$279.50' in page.locator('#season-metrics').inner_text()
        page.locator('#season-filter').select_option('planned');page.locator('#season-list').get_by_role('button',name='Mark paid',exact=True).click()
        assert 'No commitments' in page.locator('#season-list').inner_text()
        assert 'Paid $220.50' in dl('season-export')
        page.get_by_label('Step-free route',exact=True).check();page.get_by_label('Arrival / entry',exact=True).check();fill('access-note','Example note');click('access-build')
        page.get_by_label('Mark reviewed: Step-free route',exact=True).check()
        assert '1 of 2' in page.locator('#access-status').inner_text()
        assert '[Reviewed] Step-free route' in dl('access-export')
        fill('route-name','First leg');fill('route-date','2027-01-10');fill('route-time','23:30');fill('route-duration',30);fill('route-buffer',15);click('route-submit')
        fill('route-name','Next leg');fill('route-date','2027-01-11');fill('route-time','00:05');fill('route-duration',20);fill('route-buffer',0);click('route-submit')
        assert 'OVERLAP 10 min' in page.locator('#route-list').inner_text()
        fill('pack-name','Charged phone');page.get_by_role('button',name='Add pack item').click();page.get_by_label('Packed: Charged phone').check()
        assert '[Packed] Charged phone' in dl('route-export')
        page.reload(wait_until='networkidle')
        assert page.locator('#outing-list article').count()==2
        assert 'B owes A $0.33' in page.locator('#split-output').inner_text()
        assert '$279.50' in page.locator('#season-metrics').inner_text()
        assert page.get_by_label('Mark reviewed: Step-free route',exact=True).is_checked()
        assert 'OVERLAP 10 min' in page.locator('#route-list').inner_text()
        assert page.get_by_label('Packed: Charged phone').is_checked()
        page.locator('#outing-list article').first.get_by_role('button',name='Delete',exact=True).click();assert page.locator('#outing-list article').count()==1
        click('clear-all');assert page.locator('#outing-list article').count()==0 and page.locator('#route-list article').count()==0
        assert not errors,errors
        assert not external,external
        assert page.evaluate('document.documentElement.scrollWidth <= innerWidth')
        ctx.close();print(f'Trip Kit {width}px: five tools, exact cents, CRUD, persistence, privacy, exports, overlap, reduced motion and no external requests passed.')
    browser.close()
server.shutdown()
