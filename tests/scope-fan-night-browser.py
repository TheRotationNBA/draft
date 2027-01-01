from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler
import threading, pathlib
from playwright.sync_api import sync_playwright

server=ThreadingHTTPServer(('127.0.0.1',0),SimpleHTTPRequestHandler)
threading.Thread(target=server.serve_forever,daemon=True).start()
base=f'http://127.0.0.1:{server.server_port}/'
with sync_playwright() as p:
    browser=p.chromium.launch(headless=True)
    for width,height in [(390,844),(1440,1000)]:
        ctx=browser.new_context(viewport={'width':width,'height':height},reduced_motion='reduce',accept_downloads=True)
        page=ctx.new_page()
        errors=[];external=[]
        page.on('pageerror',lambda err:errors.append(str(err)))
        page.on('dialog',lambda d:d.accept())
        def route(r):
            if r.request.url.startswith(base):r.continue_()
            else:external.append(r.request.url);r.abort()
        page.route('**/*',route)
        page.goto(base+'scope-fan-night.html',wait_until='networkidle')
        assert page.get_by_role('heading',name='Fan Night',exact=True).is_visible()
        assert page.evaluate('document.documentElement.scrollWidth <= innerWidth'), 'Horizontal overflow'
        assert page.evaluate("getComputedStyle(document.documentElement).scrollBehavior")=='auto'
        for anchor in ['plan','replay','ready','crew','draw','timer']:assert page.locator('#'+anchor).count()==1
        page.locator('#plan-title').fill('Basketball night')
        page.locator('#plan-venue').fill('Private venue')
        page.locator('#plan-date').fill('2027-11-07')
        page.locator('#plan-time').fill('01:30')
        page.locator('#plan-zone').select_option('America/New_York')
        page.locator('#plan-duration').fill('90')
        page.get_by_role('button',name='Create local plan').click()
        assert 'occurs twice' in page.locator('#plan-status').inner_text()
        page.locator('#plan-fold').select_option('later')
        page.get_by_role('button',name='Create local plan').click()
        assert 'Basketball night' in page.locator('#plan-preview').inner_text()
        with page.expect_download() as d:page.get_by_role('button',name='Download calendar .ics').click()
        cal=pathlib.Path(d.value.path()).read_text()
        assert 'DTSTART:20271107T063000Z' in cal and 'DTEND:20271107T080000Z' in cal
        page.locator('#replay-title').fill('Protected game label')
        page.get_by_role('button',name='Add protected replay').click()
        assert 'Protected game label' not in page.locator('#replay-items').inner_text()
        page.get_by_role('button',name='Reveal title').click()
        assert 'Protected game label' in page.locator('#replay-items').inner_text()
        page.get_by_role('button',name='Hide all titles').click()
        assert 'Protected game label' not in page.locator('#replay-items').inner_text()
        page.locator('#ready-list input').first.check()
        assert '1 of 6' in page.locator('#ready-progress').inner_text()
        page.get_by_role('button',name='Calculate crew plan').click()
        assert '7' in page.locator('#crew-numbers').inner_text() and '$56.00' in page.locator('#crew-numbers').inner_text()
        assert 'Private venue' in page.locator('#crew-preview').inner_text()
        page.locator('#crew-yes').fill('9');page.get_by_role('button',name='Calculate crew plan').click()
        assert 'exceed invited' in page.locator('#crew-status').inner_text()
        page.locator('#draw-list').fill('Film A\nFilm B\nFilm C')
        picks=[]
        for i in range(3):
            page.get_by_role('button',name='Draw an unwatched title').click()
            picks.append(page.locator('#draw-result').inner_text().split(' · ')[0])
        assert len(set(picks))==3
        page.get_by_role('button',name='Draw an unwatched title').click()
        assert 'All eligible titles' in page.locator('#draw-result').inner_text()
        page.locator('#timer-min').fill('1');page.get_by_role('button',name='Reset',exact=True).click()
        page.get_by_role('button',name='Start',exact=True).click();page.wait_for_timeout(1200)
        assert page.locator('#timer-display').inner_text()!='01:00'
        page.get_by_role('button',name='Pause',exact=True).click();held=page.locator('#timer-display').inner_text();page.wait_for_timeout(1100);assert page.locator('#timer-display').inner_text()==held
        page.reload(wait_until='networkidle')
        assert 'Protected game label' not in page.locator('#replay-items').inner_text()
        assert '1 of 6' in page.locator('#ready-progress').inner_text()
        assert 'Basketball night' in page.locator('#plan-preview').inner_text()
        assert 'Film A' in page.locator('#draw-history').inner_text()
        assert not errors,errors
        assert not external,external
        assert page.evaluate('document.documentElement.scrollWidth <= innerWidth')
        ctx.close()
        print(f'Fan Night {width}px: six tools, timezone, ICS, protected replay, readiness, RSVP, no-repeat random draw, elapsed timer, persistence and reduced motion passed.')
    browser.close()
server.shutdown()
