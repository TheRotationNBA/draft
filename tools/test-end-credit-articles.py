"""End Credit Takes must show one subscription rail and a touch-friendly, unique post carousel."""
import os,threading
from http.server import ThreadingHTTPServer,SimpleHTTPRequestHandler
from playwright.sync_api import sync_playwright,expect
class Quiet(SimpleHTTPRequestHandler):
    def log_message(self,*args):pass

SLUGS={'the-odyssey-was','heart-of-the-beast-was','madden-what-was-the-point','why-versus-movies-dont-work','the-blind-side-an-inspirational-story','the-whisper-man-was','best-introductory-scenes-pennywise','netflixs-the-last-house-was'}
def check(browser,base,width):
    mobile=width<500
    ctx=browser.new_context(viewport={'width':width,'height':844},has_touch=mobile,is_mobile=mobile)
    page=ctx.new_page()
    page.route('**/*',lambda route:route.continue_() if route.request.url.startswith(base) else route.abort())
    page.goto(base+'football.html?hub=cinema#home',wait_until='domcontentloaded')
    shelf=page.locator('#home .fsCinemaArticles')
    shelf.wait_for(state='visible')
    expect(page.locator('.fsSubRail:visible')).to_have_count(1)
    expect(page.locator('#home .fsSubRail').get_by_role('link',name='Subscribe to End Credit Takes')).to_be_visible()
    cards=shelf.locator('.fsCinemaCard')
    expect(cards).to_have_count(len(SLUGS))
    assert set(cards.evaluate_all("(els)=>els.map(e=>e.href.split('/').pop())"))==SLUGS
    assert shelf.evaluate('(e)=>{const r=e.getBoundingClientRect();return r.left>=-1&&r.right<=innerWidth+1&&e.scrollWidth<=e.clientWidth+2}')
    shelf.scroll_into_view_if_needed()
    track=shelf.locator('.fsCinemaTrack')
    assert track.evaluate('(e)=>e.scrollWidth>e.clientWidth')
    pause=shelf.get_by_role('button',name='Pause End Credit Takes articles')
    expect(pause).to_be_visible()
    # Default motion really advances while visible, before any manual interaction.
    page.wait_for_function("document.querySelector('.fsCinemaTrack').scrollLeft>15",timeout=15000)
    if mobile:pause.tap()
    else:pause.click()
    expect(shelf.get_by_role('button',name='Play End Credit Takes articles')).to_be_visible()
    prev=shelf.get_by_role('button',name='Previous End Credit Takes article')
    if mobile:prev.tap()
    else:prev.click()
    page.wait_for_function("document.querySelector('.fsCinemaTrack').scrollLeft<15",timeout=3500)
    next_btn=shelf.get_by_role('button',name='Next End Credit Takes article')
    if mobile:next_btn.tap()
    else:next_btn.click()
    page.wait_for_function("document.querySelector('.fsCinemaTrack').scrollLeft>15",timeout=3500)
    for _ in range(3):next_btn.click();page.wait_for_timeout(250)
    expect(page.locator('.fsSubRail:visible')).to_have_count(1)
    expect(page.locator('#home .fsCinemaArticles')).to_have_count(1)
    expect(page.locator('#movieStrip')).to_be_visible()
    page.reload(wait_until='domcontentloaded')
    expect(page.locator('#home .fsCinemaArticles')).to_have_count(1)
    expect(page.locator('.fsSubRail:visible')).to_have_count(1)
    print('PASS End Credit Takes',width,'8 published articles, real autoplay, manual controls, no duplicated subscriptions',flush=True)
    ctx.close()

if __name__=='__main__':
    server=ThreadingHTTPServer(('127.0.0.1',0),Quiet)
    threading.Thread(target=server.serve_forever,daemon=True).start()
    base=f'http://127.0.0.1:{server.server_port}/'
    with sync_playwright() as pw:
        browser=pw.chromium.launch(executable_path=os.getenv('CHROMIUM_PATH'))
        for width in (390,1440):check(browser,base,width)
        browser.close()
    server.shutdown()
