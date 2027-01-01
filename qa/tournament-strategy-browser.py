import functools,pathlib,threading
from http.server import ThreadingHTTPServer,SimpleHTTPRequestHandler
from playwright.sync_api import sync_playwright
root=pathlib.Path.cwd();server=ThreadingHTTPServer(('127.0.0.1',0),functools.partial(SimpleHTTPRequestHandler,directory=str(root)));threading.Thread(target=server.serve_forever,daemon=True).start();base=f'http://127.0.0.1:{server.server_port}/'
def run(page,width):
    def open(tool):
        page.goto(base+'scope-tournament-strategy.html?tool='+tool,wait_until='networkidle')
        assert page.evaluate('document.documentElement.scrollWidth <= innerWidth')
        page.locator('#ts-sample').click();page.locator('#ts-run').click()
        assert page.locator('#ts-result table').count()>0,(tool,page.locator('#ts-status').inner_text())
        assert page.evaluate('document.documentElement.scrollWidth <= innerWidth')
    def export(needle):
        with page.expect_download() as d:page.locator('#ts-download').click()
        assert needle in pathlib.Path(d.value.path()).read_text()
    def text():return page.locator('#ts-result').inner_text()
    open('swiss');assert 'Bye: Example E' in text();assert 'No-rematch pairing' in text();export('Bye: Example E')
    page.locator('#ts-field-teams').fill('Example A | 4 | 0\nExample B | 4 | 0\nExample C | 3 | 0\nExample D | 2 | 0');page.locator('#ts-field-past').fill('Example A | Example B\nExample A | Example C\nExample A | Example D');page.locator('#ts-run').click();assert 'No complete' in page.locator('#ts-status').inner_text();assert page.locator('#ts-download').is_disabled()
    open('two');assert 'Round 1' in text();page.get_by_role('button',name='Record round outcomes').click();assert 'Round 2' in text()
    page.get_by_role('button',name='Record round outcomes').click();assert 'Eliminated' in text();export('Recorded outcomes')
    page.get_by_role('button',name='Undo last round').click();assert 'Round 2' in text();page.reload(wait_until='networkidle');assert 'Round 2' in text()
    open('group');assert 'Tie at cut – unresolved' in text();assert 'Advance' in text();export('Tie at cut')
    open('ladder');page.get_by_label('Lower-ranked challenger',exact=True).select_option('Example C');page.get_by_label('Higher-ranked defender',exact=True).select_option('Example A');page.get_by_label('Challenge winner',exact=True).select_option('Example C');page.get_by_role('button',name='Record challenge outcome').click();assert 'Example C' in page.get_by_role('table',name='Current ladder').locator('tbody tr').first.inner_text();export('Recorded challenges');page.get_by_role('button',name='Undo last challenge').click();assert 'Example A' in page.get_by_role('table',name='Current ladder').locator('tbody tr').first.inner_text()
    open('doubles');assert '6 distinct partner pairings' in text();assert page.locator('#ts-result table').count()==3;export('Round 3')
    open('series');assert '26' in page.get_by_role('table',name='Aggregate standings').locator('tbody tr').first.inner_text();export('Example A | 26')
    open('court');assert 'Earliest feasible finish slot 3' in text();export('Feasible schedule')
    page.locator('#ts-field-rest').fill('2');page.locator('#ts-run').click();assert 'No feasible' in page.locator('#ts-status').inner_text()
    open('tier');assert 'One member per tier per group' in text();orig=text();page.locator('#ts-run').click();assert text()==orig;export('Group 1')
    open('bye');assert page.get_by_role('table',name='Fairness totals').locator('tbody tr').count()==6;assert 'Consecutive repeats' in text();export('Fairness totals')
    open('qualify');assert '4 hypothetical completion scenarios' in text();assert 'Guaranteed' in text() and 'Eliminated' in text();export('Contingent / tie dependent')
    page.reload(wait_until='networkidle');assert '4 hypothetical completion scenarios' in text()
    page.once('dialog',lambda d:d.accept());page.locator('#ts-clear').click();assert page.locator('#ts-download').is_disabled()
    assert page.evaluate('document.documentElement.scrollWidth <= innerWidth')
    print(f'{width}px all ten distinct tools, validation, manual progression, persistence, undo, local worksheet downloads; no external requests',flush=True)
with sync_playwright() as p:
    browser=p.chromium.launch(headless=True)
    for width in [390,1440]:
        ctx=browser.new_context(viewport={'width':width,'height':900},reduced_motion='reduce',accept_downloads=True,service_workers='block')
        page=ctx.new_page();errors=[];external=[]
        page.on('pageerror',lambda x:errors.append(str(x)))
        def guard(r):
            if r.request.url.startswith(base):r.continue_()
            else:external.append(r.request.url);r.abort()
        page.route('**/*',guard);run(page,width);assert not errors,errors;assert not external,external;ctx.close()
    browser.close()
server.shutdown()
