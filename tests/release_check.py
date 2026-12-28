"""Run at repo root after installing playwright and its Chromium browser."""
import os
import threading
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from playwright.sync_api import sync_playwright


def test_session(browser, root, width):
    errors = []
    records = {}

    def mock_cloud(route):
        data = route.request.post_data_json
        # Only the locker RPCs use access_key; other cloud services are isolated.
        if not isinstance(data, dict) or 'access_key' not in data:
            return route.fulfill(status=503, json={'message': 'Service not mocked in locker test'})
        key = data['access_key']
        if 'rotation_remove' in route.request.url:
            del records[key]
            return route.fulfill(json=True)
        if 'body' not in data:
            return route.fulfill(json=records[key])
        assert set(data) == {'access_key', 'body', 'expected'}
        if data['expected'] != records.get(key, {}).get('rev', 0):
            return route.fulfill(status=409, body='Version conflict')
        records[key] = dict(body=data['body'], rev=data['expected'] + 1)
        return route.fulfill(json=records[key])

    def new_page():
        page = browser.new_page(viewport=dict(width=width, height=850), has_touch=width < 600)
        page.on('pageerror', lambda error: errors.append(str(error)))
        page.on('dialog', lambda dialog: dialog.accept())
        page.route('https://**', lambda route: route.abort())
        page.route('https://*.supabase.co/**', mock_cloud)
        page.goto(root + 'support.html')
        assert page.evaluate('document.documentElement.scrollWidth') <= width
        page.get_by_text('Open cloud accounts').click()
        page.wait_for_selector('#profileId')
        assert page.locator('dialog[open]').count() == 0
        return page

    page = new_page()
    read = page.evaluate
    read("""next(); next()
        seats.forEach((t,i)=>routes.set(list(t).find(p=>p.name).id,seats[1-i]))
        assets(); negotiate()
        $('passphrase').value='local-test-only-389'
        profile(true)""")
    assert len(records) == 1
    other = new_page()
    other.evaluate("""async id=>{
        $('profileId').value=id
        $('passphrase').value='local-test-only-389'
        await profile(false)
    }""", read("$('profileId').value"))
    assert other.evaluate('[current()?.n,routes.size,rounds.length]') == [3, 2, 1]
    read("cloud('update')")
    other.evaluate("cloud('update')")
    assert 'Another device' in other.locator('#syncStatus').text_content()
    read('removeLocker()')
    assert not records
    other.close()

    def mock_feed(route):
        if 'comments?' in route.request.url:
            return route.fulfill(json=[dict(id=17, body='<i>reply</i>', user=dict(login='Sam'))])
        return route.fulfill(json=[
            dict(number=9, title='[Rotation Talk] Team fit', comments=1,
                 user=dict(login='Alex'), created_at='2026-12-14'),
            dict(number=10, title='[Rotation Talk] free crypto', user=dict(login='Spam'))
        ])

    page.route('https://api.github.com/**', mock_feed)
    read('refreshFeed()')
    assert page.locator('#publicPosts article').count() == 1
    read('readReplies(9)')
    assert not page.locator('blockquote i').count()
    page.get_by_text('Report comment', exact=True).click()
    assert page.locator('#flagURL').input_value().endswith('/9#issuecomment-17')
    read("$('flagItem').close()")
    page.get_by_text('Block @sam', exact=True).click()
    assert not page.locator('#publicPosts blockquote').count()
    assert page.locator('#publicPosts article').count() == 1
    page.reload()
    assert read("mutedAuthors.has('sam')")
    read("setBlocked('sam',false)")
    assert not read("mutedAuthors.has('sam')")
    page.wait_for_function('navigator.serviceWorker.controller!==null')
    # Resume a ten-team ring of second-round picks without overriding the rules.
    page.goto(root)
    read("""document.querySelectorAll('dialog[open]').forEach(d=>d.close())
        next(); next()
        const seconds=s.picks.filter(p=>p.n>30)
        seats=[...new Set(seconds.map(p=>p.owner))].filter(t=>{
          const count=s.roster.filter(p=>p.owner===t&&sheet(p)?.[4]!=='0').length
          return count===14||count===15
        }).slice(0,10)
        s.control=seats.slice()
        routes=new Map(seats.map((t,i)=>[seconds.find(p=>p.owner===t).id,seats[(i+1)%seats.length]]))
        assets();trade(true)""")
    assert read("routes.size") == 10
    before = read("[...routes]")
    page.context.set_offline(True)
    page.reload()
    page.locator('#returnGame button.primary').click(timeout=6000)
    assert read("[...routes]") == before
    assert read("current().n===3 && $('mode').value==='screen'")
    page.get_by_role('button', name='Submit trade', exact=True).click(timeout=6000)
    assert read("s.history.length===1 && routes.size===0"), read("$('msg').textContent.slice(0,220)")
    assert read("pairs=>pairs.every(([id,t])=>s.picks.find(p=>p.id===id).owner===t)", before)
    page.reload()
    page.locator('#returnGame button.primary').click(timeout=6000)
    assert read("current().n===3 && !routes.size && s.history.length===1")
    assert read("document.documentElement.scrollWidth") <= width
    page.context.set_offline(False)
    page.context.set_offline(True)
    page.goto(root + 'support.html')
    page.get_by_text('Open cloud accounts').click()
    page.wait_for_selector('#profileId')
    page.close()
    assert not errors, errors
    print('Passed', width)


if __name__ == '__main__':
    server = ThreadingHTTPServer(('127.0.0.1', 0), SimpleHTTPRequestHandler)
    threading.Thread(target=server.serve_forever, daemon=True).start()
    with sync_playwright() as pw:
        chromium = pw.chromium.launch(executable_path=os.getenv('CHROMIUM_PATH'))
        for screen in (320, 390, 1440):
            test_session(chromium, f'http://127.0.0.1:{server.server_port}/', screen)
        chromium.close()
    server.shutdown()
