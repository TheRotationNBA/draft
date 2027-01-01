"""Actual browser checks: source archive cards and static share pages, no live network."""
from pathlib import Path
from playwright.sync_api import sync_playwright,expect
from http.server import SimpleHTTPRequestHandler,ThreadingHTTPServer
import threading,os
ROOT=Path(__file__).resolve().parents[1]
class Quiet(SimpleHTTPRequestHandler):
    def __init__(self,*args,**kwargs):super().__init__(*args,directory=str(ROOT),**kwargs)
    def log_message(self,*_):pass
server=ThreadingHTTPServer(('127.0.0.1',0),Quiet)
threading.Thread(target=server.serve_forever,daemon=True).start()
base=f'http://127.0.0.1:{server.server_port}/'
try:
    with sync_playwright() as pw:
        browser=pw.chromium.launch(executable_path=os.getenv('CHROMIUM_PATH'))
        for width in (320,390,1440):
            page=browser.new_page(viewport={'width':width,'height':900},service_workers='block')
            page.route('https://**',lambda r:r.abort())
            errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
            page.goto(base+'scope-editorial-growth.html')
            expect(page.get_by_role('heading',name="Nick’s Editorial Hub")).to_be_visible()
            expect(page.locator('#articles .article')).to_have_count(9)
            post=page.evaluate('window.ScopeNickArticles[0]')
            card=page.locator('#articles .article').first
            expect(card.locator('h3 a')).to_have_attribute('href','https://thefullscope.substack.com/p/'+post['slug'])
            expect(card.get_by_role('link',name='Share preview page ↗')).to_have_attribute('href','./article-previews/'+post['slug']+'.html')
            assert page.evaluate('document.documentElement.scrollWidth<=innerWidth+1'),('editorial overflow',width)
            card.get_by_role('link',name='Share preview page ↗').click()
            expect(page.get_by_role('heading',name=post['title'],exact=True)).to_be_visible()
            expect(page.get_by_role('link',name='Read the original article ↗')).to_have_attribute('href','https://thefullscope.substack.com/p/'+post['slug'])
            expect(page.locator('head link[rel=canonical]')).to_have_attribute('href','https://thefullscope.substack.com/p/'+post['slug'])
            expect(page.locator('head meta[name=robots]')).to_have_attribute('content','noindex,follow')
            expect(page.locator('head meta[property="og:image"]')).to_have_attribute('content','https://therotationnba.github.io/draft/assets/share/articles/'+post['slug']+'.png')
            page.wait_for_function("document.querySelector('img.card').complete&&document.querySelector('img.card').naturalWidth===1200")
            assert page.evaluate('document.documentElement.scrollWidth<=innerWidth+1'),('preview overflow',width)
            assert not errors,errors
            page.close()
        # Static catalog survives even if JavaScript is unavailable.
        ctx=browser.new_context(java_script_enabled=False,viewport={'width':390,'height':844},service_workers='block')
        page=ctx.new_page();page.route('https://**',lambda r:r.abort())
        page.goto(base+'scope-editorial-growth.html')
        expect(page.locator('#articles h3 a')).to_have_count(9)
        expect(page.locator('#articles a[href*="article-previews/"]')).to_have_count(9)
        ctx.close();browser.close()
finally:server.shutdown()
print('PASS actual 320/390/1440 editorial and static preview pages, original article destinations, metadata image and no-JavaScript catalog')
