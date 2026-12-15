"""Opt-in integration test. Only create and remove an ephemeral synthetic save."""
import secrets
import threading
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from playwright.sync_api import sync_playwright

with ThreadingHTTPServer(('127.0.0.1',0),SimpleHTTPRequestHandler) as server, sync_playwright() as pw:
    threading.Thread(target=server.serve_forever,daemon=True).start()
    browser=pw.chromium.launch()
    def session(width):
        p=browser.new_page(viewport={'width':width,'height':844},service_workers='block')
        p.on('dialog',lambda d:d.accept())
        p.route('https://**',lambda r:r.abort())
        for rpc in ('rotation_sync','rotation_remove'):
            p.route('https://ttgtgkurnnfimdwaknsb.supabase.co/rest/v1/rpc/'+rpc,lambda r:r.continue_())
        p.goto(f'http://127.0.0.1:{server.server_port}/index.html?account=manage')
        p.wait_for_selector('#profileId')
        return p
    a,b=session(390),session(412)
    secret=secrets.token_urlsafe(32)
    a.evaluate("""async pw=>{
        next();next()
        seats.forEach((t,i)=>routes.set(list(t).find(p=>p.name).id,seats[1-i]))
        assets();negotiate()
        $('passphrase').value=pw
        await profile(true)
    }""",secret)
    assert a.evaluate('locker?.rev===1'), 'Temporary account creation failed'
    try:
        b.evaluate("""async ([id,pw])=>{
            $('profileId').value=id
            $('passphrase').value=pw
            await profile(false)
        }""",[a.evaluate("$('profileId').value"),secret])
        assert b.evaluate('[current()?.n,routes.size,rounds.length]')==[3,2,1]
        print('Restored draft, both trade assets and negotiation history')
        a.evaluate("cloud('update')")
        assert a.evaluate('locker?.rev===2')
        b.evaluate("cloud('update')")
        assert 'Another device' in b.locator('#syncStatus').text_content()
        print('Stale write rejected')
    finally:
        a.evaluate('removeLocker()')
        assert 'Deleted from cloud' in a.locator('#syncStatus').text_content()
        print('Temporary save deleted')
        browser.close()
