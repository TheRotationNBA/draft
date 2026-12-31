"""Verify every featured photo, era selection, navigation and touch autoplay."""
import os,threading
from http.server import ThreadingHTTPServer,SimpleHTTPRequestHandler
from playwright.sync_api import sync_playwright,expect

class Quiet(SimpleHTTPRequestHandler):
    def log_message(self,*args):pass

NBA={'nat-holman','george-mikan','wilt-chamberlain','bill-russell','kareem','julius-erving','larry-bird','magic-johnson','michael-jordan','shaquille-oneal','kobe-bryant','tim-duncan','stephen-curry','victor-wembanyama'}
NFL={'troy-aikman','sammy-baugh','otto-graham','jim-brown','bob-lilly','roger-staubach','walter-payton','tony-dorsett','joe-montana','jerry-rice','emmitt-smith','michael-irvin','deion-sanders','tom-brady','patrick-mahomes','barry-sanders'}

def test(browser,base,width,sport):
    mobile=width<500
    ctx=browser.new_context(viewport={'width':width,'height':844},is_mobile=mobile,has_touch=mobile,reduced_motion='reduce')
    page=ctx.new_page()
    page.route('**/*',lambda route:route.continue_() if route.request.url.startswith(base) else route.abort())
    path,selector,required=('index.html#mock','#vintage',NBA) if sport=='NBA' else ('football.html#draft','#nflVintage',NFL)
    page.goto(base+path,wait_until='domcontentloaded')
    panel=page.locator(selector+'.scopeArchive');panel.wait_for(state='visible')
    # The production NBA page deliberately opens the newsletter invitation on entry.
    popup=page.locator('#scopePopup[open] #scopeLater')
    if popup.count():popup.click()
    panel.scroll_into_view_if_needed()
    expect(panel.get_by_role('button',name='Play legend rotation')).to_be_visible()
    first=panel.get_attribute('data-legend')
    assert first==('nat-holman' if sport=='NBA' else 'troy-aikman')
    count=int(panel.locator('.archiveCount').inner_text().split('/')[-1])
    seen=set()
    for n in range(count):
        slug=panel.get_attribute('data-legend')
        seen.add(slug)
        assert not any(x in slug for x in ['lebron','shai','luka','packers','buffalo-bills'])
        text=panel.locator('.archiveTeam').inner_text().lower()
        if sport=='NFL':assert 'packers' not in text and 'bills' not in text
        photo=panel.locator('.archivePhoto img')
        photo.evaluate('(e)=>e.decode()')
        assert photo.evaluate('(e)=>e.complete&&e.naturalWidth>0')
        # Larger images are deliberate on both desktop and narrow phone viewports.
        size=photo.evaluate('(e)=>({width:e.clientWidth,height:e.clientHeight})')
        min_width=125 if mobile else 155
        assert size['width']>=min_width and size['height']>=min_width*1.25,(sport,width,slug,size)
        assert panel.locator('.archiveControls button').first.evaluate('(e)=>e.getBoundingClientRect().height')>=40
        assert panel.locator('.archivePhoto').get_attribute('href').startswith('https://commons.wikimedia.org/wiki/')
        assert panel.evaluate('(e)=>{const r=e.getBoundingClientRect();return r.left>=-1&&r.right<=innerWidth+1&&e.scrollWidth<=e.clientWidth+2}'),(width,sport,slug)
        next_button=panel.get_by_role('button',name='Next legend')
        if mobile:next_button.tap()
        else:next_button.click()
    assert required<=seen,(required-seen,seen)
    assert len(seen)==count
    assert panel.get_attribute('data-legend')==first
    panel.get_by_role('button',name='Previous legend').click()
    assert panel.get_attribute('data-legend')!=first
    panel.get_by_role('button',name='Next legend').click()
    assert panel.get_attribute('data-legend')==first
    # Reduced motion must start paused. Explicit Play works on desktop and touch.
    play=panel.get_by_role('button',name='Play legend rotation')
    if mobile: play.tap()
    else:
        play.click()
        page.mouse.move(width-2,2)
    expect(panel.get_by_role('button',name='Pause legend rotation')).to_be_visible()
    page.wait_for_function('(sel)=>document.querySelector(sel).dataset.legend!=='+repr(first),arg=selector,timeout=12500)
    panel.get_by_role('button',name='Pause legend rotation').click()
    expect(panel.get_by_role('button',name='Play legend rotation')).to_be_visible()
    if sport=='NFL':
        page.evaluate("location.hash='#trade'")
        expect(panel).to_be_hidden()
        page.evaluate("location.hash='#draft'")
        expect(panel).to_be_visible()
    print('PASS',sport,width,count,'local player pictures, original panel, controls and explicit autoplay',flush=True)
    ctx.close()

if __name__=='__main__':
    server=ThreadingHTTPServer(('127.0.0.1',0),Quiet)
    threading.Thread(target=server.serve_forever,daemon=True).start()
    base=f'http://127.0.0.1:{server.server_port}/'
    with sync_playwright() as pw:
        browser=pw.chromium.launch(executable_path=os.getenv('CHROMIUM_PATH'),args=['--no-sandbox'])
        for width in (320,390,1440):
            for sport in ('NBA','NFL'):test(browser,base,width,sport)
        browser.close()
    server.shutdown()
