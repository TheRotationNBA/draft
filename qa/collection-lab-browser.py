import functools,pathlib,threading
from http.server import ThreadingHTTPServer,SimpleHTTPRequestHandler
from playwright.sync_api import sync_playwright
root=pathlib.Path.cwd();server=ThreadingHTTPServer(('127.0.0.1',0),functools.partial(SimpleHTTPRequestHandler,directory=str(root)))
threading.Thread(target=server.serve_forever,daemon=True).start();base=f'http://127.0.0.1:{server.server_port}/'
def run(page,width):
    def fill(id,v):page.locator('#cl-'+id).fill(str(v))
    def select(id,v):page.locator('#cl-'+id).select_option(str(v))
    def click(id):page.locator('#cl-'+id).click()
    def btn(name,scope='body'):page.locator(scope).get_by_role('button',name=name,exact=True).first.click()
    def dl(id,needle):
        with page.expect_download() as d:click(id)
        assert needle in pathlib.Path(d.value.path()).read_text()
    page.goto(base+'scope-collection-lab.html',wait_until='networkidle')
    assert page.evaluate('document.documentElement.scrollWidth <= innerWidth')
    for k,v in {'w':100,'h':60}.items():fill('shelf-'+k,v)
    btn('Set shelf dimensions')
    def piece(name,w,h,x,y):
        for k,v in {'name':name,'w':w,'h':h,'x':x,'y':y}.items():fill('piece-'+k,v)
        btn('Place item')
    piece('Original display A',20,30,0,0)
    piece('Original display B',10,10,10,0)
    assert 'overlaps' in page.locator('#cl-shelf-status').inner_text()
    piece('Original display B',10,10,20,0)
    assert '11.7%' in page.locator('#cl-shelf-metrics').inner_text()
    page.locator('#cl-diagram g[aria-label="Edit shelf item Original display B"]').focus()
    page.keyboard.press('Enter');assert page.locator('#cl-piece-name').input_value()=='Original display B'
    fill('piece-x',95);btn('Place item');assert 'exceeds' in page.locator('#cl-shelf-status').inner_text()
    fill('piece-x',30);btn('Place item');dl('shelf-export','left 30')
    # shrinking with placed item would fail without discarding.
    fill('shelf-w',25);btn('Set shelf dimensions');assert 'exceeds' in page.locator('#cl-shelf-status').inner_text()
    for name,m,f,s in [('Example top',5,4,2),('Example second',3,3,3)]:
        fill('wish-name',name)
        for k,v in {'meaning':m,'focus':f,'space':s}.items():select('wish-'+k,v)
        btn('Save wishlist priority')
    assert 'Example top' in page.locator('#cl-wish-list article').first.inner_text()
    assert '41 / 50' in page.locator('#cl-wish-list article').first.inner_text()
    dl('wish-export','Example top · 41/50')
    for date,condition in [('2027-01-01','Not inspected'),('2027-02-01','Observation noted')]:
        fill('inspect-item','Example item');fill('inspect-date',date)
        page.get_by_label('Surface observation',exact=True).select_option(condition)
        fill('inspect-note','Original personal observation');btn('Save inspection')
    page.locator('#cl-inspect-a').select_option(label='Example item · 2027-01-01')
    page.locator('#cl-inspect-b').select_option(label='Example item · 2027-02-01')
    click('inspect-compare');assert '1 of 5 observations differ' in page.locator('#cl-inspect-diff').inner_text()
    dl('inspect-export','Surface: Observation noted')
    for date,claim,kind in [('2027-01-03','Example date A','Receipt or record'),('2027-01-04','Example date B','Personal recollection')]:
        for k,v in {'item':'Example item','date':date,'topic':'Event date','claim':claim}.items():fill('source-'+k,v)
        select('source-type',kind);btn('Save source record')
    assert 'Differing source wording' in page.locator('#cl-source-differences').inner_text()
    for date,note in [('2027-02-01','Later own record'),('2027-01-02','Earlier own record')]:
        fill('custody-item','Example item');fill('custody-date',date);fill('custody-note',note);btn('Save custody event')
    assert '2027-01-02' in page.locator('#cl-custody-list article').first.inner_text()
    dl('provenance-export','Matching topics with differing wording: 1')
    page.reload(wait_until='networkidle')
    assert '11.7%' in page.locator('#cl-shelf-metrics').inner_text()
    assert '41 / 50' in page.locator('#cl-wish-list article').first.inner_text()
    assert page.locator('#cl-inspect-list article').count()==2
    assert 'Differing source wording' in page.locator('#cl-source-differences').inner_text()
    btn('Edit source','#cl-source-list article:last-child');fill('source-claim','Example date A');btn('Save source record')
    assert 'No differing wording' in page.locator('#cl-source-differences').inner_text()
    page.once('dialog',lambda d:d.accept());btn('Remove custody event','#cl-custody-list')
    assert page.locator('#cl-custody-list article').count()==1
    assert page.evaluate('document.documentElement.scrollWidth <= innerWidth')
    print(f'{width}px verified shelf geometry, keyboard placement edit, ranked priorities, condition differences, provenance wording, dated custody, persistence and text exports',flush=True)
with sync_playwright() as p:
    browser=p.chromium.launch(headless=True)
    for width in [390,1440]:
        ctx=browser.new_context(viewport={'width':width,'height':900},reduced_motion='reduce',accept_downloads=True,service_workers='block')
        page=ctx.new_page();errs=[];outside=[]
        page.on('pageerror',lambda x:errs.append(str(x)))
        def guard(r):
            if r.request.url.startswith(base):r.continue_()
            else:outside.append(r.request.url);r.abort()
        page.route('**/*',guard);run(page,width);assert not errs,errs;assert not outside,outside;ctx.close()
    browser.close()
server.shutdown()
