"""Public-page interruption recovery; independent browser contexts, no live APIs."""
import os
import threading
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from playwright.sync_api import sync_playwright, expect


class Quiet(SimpleHTTPRequestHandler):
    unavailable=False
    def do_GET(self):
        if self.unavailable:
            self.send_error(503,'Simulated public origin unavailable')
            return
        super().do_GET()
    def log_message(self, *_):
        pass


def check(browser, root, width):
    errors = []
    context = browser.new_context(viewport={'width':width,'height':900}, has_touch=width<600)
    page = context.new_page()
    page.set_default_timeout(15000)
    page.on('console',lambda msg: print('BROWSER',msg.text[:180],flush=True) if 'offline-support' in msg.text else None)
    page.on('pageerror', lambda error: errors.append(str(error)))
    page.on('dialog', lambda dialog: dialog.accept())
    # All real external services are disconnected; only the local static site is served.
    context.route('https://**', lambda route: route.abort())
    def cached(paths):
        page.wait_for_function("""async paths=>{
          for(const path of paths)if(!await caches.match(new URL(path,location.origin+'/')))return false;
          return true;
        }""", arg=paths, timeout=30000)
    try:
        # First visit is the NFL/home page, not the original NBA PWA.
        page.goto(root+'football.html#draft', wait_until='domcontentloaded')
        expect(page.get_by_role('button',name='Next pick',exact=True)).to_be_visible()
        page.wait_for_function('navigator.serviceWorker.controller!==null', timeout=30000)
        cached(['football.html','offline-support.js?v=1','scope-palette.css?v=reference4','legend-cards.js?v=2'])
        assert page.locator('#scopeOfflineStatus').count()==0
        page.get_by_role('button',name='Next pick',exact=True).click()
        expect(page.locator('#panel .clock small')).to_contain_text('PICK 2 OF')
        page.get_by_role('button',name='Save session',exact=True).click()
        expect(page.locator('#resumeStatus')).to_contain_text('Saved on this device')

        # Visit a secondary public destination online, then reload it offline.
        page.goto(root+'sports-center.html?view=explore&league=NFL', wait_until='domcontentloaded')
        expect(page.locator('#sc-tabs')).to_be_visible()
        cached(['sports-center.html','sports-center.js?v=6','sports-center.css?v=4','offline-support.js?v=1'])
        Quiet.unavailable=True
        context.set_offline(True)
        page.wait_for_function('navigator.onLine===false')
        page.reload(wait_until='domcontentloaded')
        print('HQ offline diagnostic:',page.evaluate('''()=>({online:navigator.onLine,secure:isSecureContext,conn:!!document.getElementById('connection'),script:[...document.scripts].some(s=>s.src.includes('offline-support.js')),banner:!!document.getElementById('scopeOfflineStatus'),controller:!!navigator.serviceWorker.controller})'''), 'errors:', errors,flush=True)
        expect(page.locator('#scopeOfflineStatus')).to_be_visible(timeout=12000)
        assert page.locator('html').get_attribute('data-scope-cached')=='true'
        expect(page.locator('#scopeOfflineStatus')).to_contain_text('Live scores, news')
        expect(page.locator('#sc-tabs')).to_be_visible()
        assert page.evaluate('document.documentElement.scrollWidth')<=width
        # The original online path and query/hash still work from the saved shell.
        page.goto(root+'football.html#draft', wait_until='domcontentloaded')
        expect(page.locator('#scopeOfflineStatus')).to_be_visible()
        expect(page.get_by_role('button',name='Next pick',exact=True)).to_be_visible()
        expect(page.locator('#resumeBtn')).to_be_visible()
        page.locator('#resumeBtn').click()
        expect(page.locator('#panel .clock small')).to_contain_text('PICK 2 OF')
        page.get_by_role('button',name='Next pick',exact=True).click()
        expect(page.locator('#panel .clock small')).to_contain_text('PICK 3 OF')
        assert page.evaluate('document.documentElement.scrollWidth')<=width
        # The existing NBA local simulator shell remains available.
        page.goto(root+'?sport=basketball', wait_until='domcontentloaded')
        expect(page.locator('#connection')).to_contain_text('Offline')
        # Cache keys cannot contain external origins, staff pages or secret/token parameters.
        keys=page.evaluate("""async()=>{
         const names=await caches.keys();const out=[];
         for(const name of names)for(const r of await (await caches.open(name)).keys())out.push(r.url);
         return out;
        }""")
        assert keys and all(k.startswith(root) for k in keys), keys[:8]
        assert not any('admin.html' in k or '/rpc/' in k or 'token=' in k or 'secret=' in k for k in keys)
        Quiet.unavailable=False
        context.set_offline(False)
        page.goto(root+'football.html#draft', wait_until='domcontentloaded')
        expect(page.get_by_role('button',name='Next pick',exact=True)).to_be_visible()
        expect(page.locator('#scopeOfflineStatus')).to_be_hidden()
        assert not errors, errors
        print(f'PASS {width}px: first NFL visit, public HQ fallback, offline saved draft resume, NBA shell, online recovery, private cache exclusions',flush=True)
    finally:
        Quiet.unavailable=False
        context.close()


if __name__=='__main__':
    server=ThreadingHTTPServer(('127.0.0.1',0),Quiet)
    threading.Thread(target=server.serve_forever,daemon=True).start()
    try:
        with sync_playwright() as p:
            browser=p.chromium.launch(executable_path=os.getenv('CHROMIUM_PATH'))
            try:
                for width in (320,390,1440):
                    check(browser,f'http://127.0.0.1:{server.server_port}/',width)
            finally:
                browser.close()
    finally:
        server.shutdown()
