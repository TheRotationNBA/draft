import functools, pathlib, threading
from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler
from playwright.sync_api import sync_playwright
root=pathlib.Path.cwd()
server=ThreadingHTTPServer(('127.0.0.1',0),functools.partial(SimpleHTTPRequestHandler,directory=str(root)))
threading.Thread(target=server.serve_forever,daemon=True).start()
base=f'http://127.0.0.1:{server.server_port}/'
def run(page,width):
    def fill(id,value):page.locator('#'+id).fill(str(value))
    def click(id):page.locator('#'+id).click()
    def btn(name,scope='body'):return page.locator(scope).get_by_role('button',name=name,exact=True).first
    def download(id,needle,absent=None):
        with page.expect_download() as d:click(id)
        text=pathlib.Path(d.value.path()).read_text()
        assert needle in text, text
        if absent:assert absent not in text,text
    page.goto(base+'scope-tv-companion.html#episodes',wait_until='networkidle')
    assert page.evaluate('document.documentElement.scrollWidth <= innerWidth')
    fill('tv-show-name','Original Example Series');btn('Add series').click()
    fill('tv-season-number',1);fill('tv-season-count',4);btn('Add or update season').click()
    fill('tv-season-number',2);fill('tv-season-count',3);btn('Add or update season').click()
    page.get_by_role('button',name='S01E01 unwatched, mark watched',exact=True).click()
    page.get_by_role('button',name='S01E03 unwatched, mark watched',exact=True).click()
    page.get_by_role('button',name='S02E01 unwatched, mark watched',exact=True).click()
    assert '3 / 7' in page.locator('#tv-progress').inner_text()
    assert 'S01E02' in page.locator('#tv-progress').inner_text()
    download('tv-episode-export','S02E01 Watched')
    page.locator('#tv-note-episode').select_option('1:2');fill('tv-note-text','PRIVATE ORIGINAL OBSERVATION');btn('Save note').click()
    assert 'PRIVATE ORIGINAL OBSERVATION' not in page.locator('#tv-notes').inner_text()
    assert 'PRIVATE ORIGINAL OBSERVATION' not in page.locator('#tv-notes').inner_html()
    # Decline reveal, then deliberately confirm.
    page.once('dialog',lambda d:d.dismiss());btn('Reveal note','#tv-notes').click()
    assert 'PRIVATE ORIGINAL OBSERVATION' not in page.locator('#tv-notes').inner_text()
    page.once('dialog',lambda d:d.accept());btn('Reveal note','#tv-notes').click()
    assert 'PRIVATE ORIGINAL OBSERVATION' in page.locator('#tv-notes').inner_text()
    btn('Hide note','#tv-notes').click()
    page.locator('#tv-note-watched').check();assert 'No matching notes' in page.locator('#tv-notes').inner_text()
    page.locator('#tv-note-watched').uncheck()
    download('tv-note-export','S01E02 · Unwatched','PRIVATE ORIGINAL OBSERVATION')
    fill('tv-plan-start','2028-02-28');fill('tv-plan-runtime',45);fill('tv-plan-available',90);btn('Calculate catch-up plan').click()
    r=page.locator('#tv-plan-result').inner_text();assert '2 viewing day(s)' in r and '2028-02-29' in r and '180 total' in r
    download('tv-plan-export','2028-02-29 · 90 min · S02E02, S02E03')
    fill('tv-plan-available',44);btn('Calculate catch-up plan').click();assert 'full episode' in page.locator('#tv-plan-status').inner_text();assert page.locator('#tv-plan-export').is_disabled()
    for name,note in [('Original Alpha','Invented explorer'),('Original Beta','Invented teammate')]:
        fill('tv-char-name',name);fill('tv-char-note',note);btn('Add character').click()
    page.locator('#tv-edge-a').select_option(label='Original Alpha');page.locator('#tv-edge-b').select_option(label='Original Beta');fill('tv-edge-label','Fictional teammates');btn('Save relationship').click()
    btn('Show connections','#tv-characters').click();assert 'Fictional teammates' in page.locator('#tv-characters').inner_text()
    btn('Edit relationship','#tv-characters').click();fill('tv-edge-label','Original alliance');btn('Save relationship').click();assert 'Original alliance' in page.locator('#tv-characters').inner_text()
    download('tv-map-export','Original Alpha ↔ Original Beta — Original alliance')
    page.reload(wait_until='networkidle')
    assert '3 / 7' in page.locator('#tv-progress').inner_text()
    assert 'PRIVATE ORIGINAL OBSERVATION' not in page.locator('#tv-notes').inner_html()
    btn('Show connections','#tv-characters').click()
    assert 'Original alliance' in page.locator('#tv-characters').inner_text()
    # Multiple series remain separate.
    fill('tv-show-name','Second Original Series');btn('Add series').click()
    assert '0 / 0' in page.locator('#tv-progress').inner_text()
    assert 'Original Alpha' not in page.locator('#tv-characters').inner_text()
    page.locator('#tv-select').select_option(label='Original Example Series')
    assert '3 / 7' in page.locator('#tv-progress').inner_text()
    # Removing a character removes linked edges.
    page.once('dialog',lambda d:d.accept());btn('Delete character','#tv-characters').click()
    assert '0 connection(s)' in page.locator('#tv-characters').inner_text()
    assert page.evaluate('document.documentElement.scrollWidth <= innerWidth')
    print(f'{width}px: four actual workflows passed; local persistence, concealed spoiler DOM and safe exports, no outbound access',flush=True)
with sync_playwright() as p:
    browser=p.chromium.launch(headless=True)
    for width in [390,1440]:
        context=browser.new_context(viewport={'width':width,'height':900},reduced_motion='reduce',accept_downloads=True,service_workers='block')
        page=context.new_page();errs=[];outside=[]
        page.on('pageerror',lambda x:errs.append(str(x)))
        def gate(route):
            if route.request.url.startswith(base):route.continue_()
            else:outside.append(route.request.url);route.abort()
        page.route('**/*',gate);run(page,width);assert not errs,errs;assert not outside,outside;context.close()
    browser.close()
server.shutdown()
