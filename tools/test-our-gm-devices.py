"""Independent-browser Our GM QA against a deterministic, in-memory RPC fixture.

All public network requests are intercepted. This complements the rolled-back
production SQL transaction tests; it does not create any production user or league.
Run from the repository root after installing Playwright and Chromium.
"""
import copy
import os
import re
import secrets
import tempfile
import threading
from datetime import datetime, timezone
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from playwright.sync_api import sync_playwright, expect

CORS = {
    'access-control-allow-origin': '*',
    'access-control-allow-methods': 'POST, OPTIONS',
    'access-control-allow-headers': 'apikey, authorization, content-type, x-client-info',
}


class Fixture:
    def __init__(self, sport, size):
        self.sport = sport
        self.size = size
        self.room = secrets.token_hex(8).upper()
        self.data = None
        self.members = []
        self.calls = []
        self.pool = [[f'Fixture Player {i:02}', 'RB' if sport == 'NFL' else 'PG', 10, 'DAL' if sport == 'NFL' else 'BOS'] for i in range(1, 30)]

    def reply(self, route):
        if route.request.method == 'OPTIONS':
            return route.fulfill(status=204, headers=CORS)
        req = route.request.post_data_json
        assert req['sport_id'] == self.sport
        key, act, room, payload = (req[k] for k in ('secret', 'act', 'room', 'payload'))
        assert re.fullmatch(r'[0-9a-f]{64}', key), 'invalid browser-generated manager key'
        self.calls.append((act, key))
        member = self.members.index(key) + 1 if key in self.members else 0
        def send(obj):
            return route.fulfill(json=obj, headers=CORS)
        def fail(reason):
            return send({'error': reason})
        if act == 'feed':
            return send(dict(pool=self.pool, checked='2026-12-31', health={}))
        if act == 'directory':
            rooms = []
            if self.data and member:
                rooms = [dict(room=self.room, title=self.data['title'], size=self.size,
                              joined=len(self.members), member=True, format='Classic')]
            return send(dict(rooms=rooms, manager='fixture-manager', missingCached=[c for c in payload.get('cached',[]) if self.data is None or c!=self.room]))
        if act == 'new':
            assert self.data is None and payload['cap'] == self.size
            assert payload['rules']['config']['rounds'] == 2
            self.members.append(key)
            member = 1
            self.data = dict(room=self.room, title=payload['title'], names=[payload['name']],
                             size=self.size, stage='lobby', rules=payload['rules'], picks=[],
                             past=[], active={}, activity=[], chat=[], brands={}, offers=[],
                             stats={}, tick=datetime.now(timezone.utc).isoformat())
        elif self.data is None or room != self.room:
            return send({'error':'League not found','missing':True})
        elif act == 'join':
            if member or len(self.members) >= self.size or self.data['stage'] != 'lobby':
                return fail('Cannot join')
            self.members.append(key)
            member = len(self.members)
            self.data['names'].append(payload['name'])
        elif act == 'delete_league':
            if member != 1 or payload.get('confirmRoom') != self.room or payload.get('confirmTitle') != self.data['title']:
                return fail('Permission or confirmation failed')
            self.data = None
            self.members = []
            return send({'deleted':True,'room':self.room})
        elif act == 'draft':
            if member != 1 or len(self.members) != self.size:
                return fail('Commissioner only')
            self.data['stage'] = 'draft'
        elif act == 'pick':
            turn = len(self.data['picks'])
            round_no, slot = divmod(turn, self.size)
            expected = self.size - slot if round_no % 2 else slot + 1
            if member != expected or payload['turn'] != turn or payload['player'] in self.data['picks']:
                return fail('Invalid draft turn')
            self.data['picks'].append(payload['player'])
            # The test exercises both rounds but stops before season start.
        elif act != 'view':
            return fail('Unimplemented fixture action')
        result = copy.deepcopy(self.data)
        if not member:
            for field in ('picks', 'past', 'active', 'activity', 'chat', 'offers', 'stats'):
                result.pop(field, None)
        return send(dict(me=member, data=result))


class Quiet(SimpleHTTPRequestHandler):
    def log_message(self, *_):
        pass


def open_device(browser, base, fixture, width, errors, contexts):
    context = browser.new_context(viewport={'width': width, 'height': 860},
                                  has_touch=width < 600, accept_downloads=True,
                                  service_workers='block')
    contexts.append(context)
    context.route('https://**', lambda route: route.abort())
    context.route('**/rest/v1/rpc/scope_club', fixture.reply)
    page = context.new_page()
    page.set_default_timeout(12000)
    page.on('pageerror', lambda error: errors.append(str(error)))
    page.on('dialog', lambda dialog: dialog.accept())
    filename = 'football.html' if fixture.sport == 'NFL' else 'index.html'
    page.goto(base + filename + '?fantasy=1', wait_until='domcontentloaded')
    expect(page.locator('#fantasyRoom')).to_be_visible()
    expect(page.locator('#newL')).to_be_visible()
    expect(page.locator('#directoryGM')).to_contain_text('No memberships yet.')
    page.wait_for_function('!!localStorage.getItem("scopeManager")')
    assert page.locator('#fantasyRoom').evaluate('e => e.getBoundingClientRect().width <= innerWidth')
    return page


def view(page, room):
    page.locator('#invite').fill(room)
    page.locator('#look').click()


def assert_stage(page, stage):
    expect(page.locator('#fantasyRoom')).to_contain_text(' · ' + stage.upper())


def expect_pick(page, number, timeout=12000):
    expect(page.locator('#actionF h3.xpWin')).to_contain_text(f'Pick {number} /', timeout=timeout)


def check(browser, base, sport, size):
    fixture = Fixture(sport, size)
    contexts, errors = [], []
    pages = []
    try:
        for width in [390, 320, 1440, 390][:size]:
            pages.append(open_device(browser, base, fixture, width, errors, contexts))
        commissioner = pages[0]
        keys = [p.evaluate('localStorage.getItem("scopeManager")') for p in pages]
        assert len(set(keys)) == size, 'browser contexts shared a private manager key'
        commissioner.locator('#newL').click()
        commissioner.locator('#leagueTitle').fill('Independent QA league')
        commissioner.locator('#teamTitle').fill('Commissioner')
        commissioner.locator('#sizeF').select_option(str(size))
        commissioner.locator('#cfstarters').fill('1')
        commissioner.locator('#cfrounds').select_option('2')
        commissioner.locator('#createF').click()
        assert_stage(commissioner, 'lobby')
        expect(commissioner.locator('#actionF')).to_contain_text(f'1 of {size} teams joined')
        for i, page in enumerate(pages[1:], 2):
            view(page, fixture.room)
            expect(page.locator('#joinF')).to_be_visible()
            expect(page.locator('#draftF')).to_have_count(0)
            expect(page.locator('#editF')).to_have_count(0)
            page.locator('#nameF').fill(f'Manager {i}')
            page.locator('#joinF').click()
            assert_stage(page, 'lobby')
            expect(page.locator('#fantasyRoom')).to_contain_text(f'Manager {i} (you)')
        commissioner.locator('#reloadF').click()
        expect(commissioner.locator('#draftF')).to_be_visible()
        # Manager 2 is preparing a chat message when the commissioner starts.
        # Switching that device back to the foreground should update its status
        # immediately, without erasing the unfinished message.
        waiting = pages[1]
        waiting.locator('details').filter(has=waiting.locator('#chatText')).locator('summary').click()
        waiting.locator('#chatText').fill('Unsent fixture message')
        commissioner.locator('#draftF').click()
        assert_stage(commissioner, 'draft')
        waiting.bring_to_front()
        waiting.evaluate("document.dispatchEvent(new Event('visibilitychange'))")
        expect(waiting.locator('#reloadF')).to_contain_text('update available', timeout=6000)
        expect(waiting.locator('#fmsg')).to_contain_text('league changed on another device')
        expect(waiting.locator('#chatText')).to_have_value('Unsent fixture message')
        # Check independent views: non-owners get no pick button on turn one.
        for page in pages[1:]:
            page.locator('#reloadF').click()
            assert_stage(page, 'draft')
            expect(page.locator('#pF0')).to_have_count(0)
        expect(commissioner.locator('#pF0')).to_be_visible()
        commissioner.locator('#searchF').fill('Fixture Player 01')
        commissioner.locator('#pF0').click()
        expect_pick(commissioner, 2)
        expect(commissioner.locator('#actionF')).to_contain_text('1. Commissioner · Fixture Player 01')
        # One independent device must see the new pick through real auto refresh,
        # not a manual reload (the UI polls every 12 seconds).
        next_page = pages[1]
        next_page.bring_to_front()
        expect_pick(next_page, 2, timeout=20000)
        expect(next_page.locator('#actionF')).to_contain_text('1. Commissioner · Fixture Player 01')
        expect(next_page.locator('#pF0')).to_be_visible()
        next_page.locator('#searchF').fill('Fixture Player 02')
        next_page.locator('#pF0').click()
        expect_pick(next_page, 3)
        expect(next_page.locator('#actionF')).to_contain_text('2. Manager 2 · Fixture Player 02')
        assert fixture.data['picks'] == ['Fixture Player 01', 'Fixture Player 02']
        # Complete the first round and start the reverse round. Each new turn
        # is loaded on the independently signed-in browser for that manager.
        for turn in range(2, size + 1):
            owner = size - 1 if turn == size else turn
            page = pages[owner]
            name = f'Fixture Player {turn + 1:02}'
            if turn == size:
                # Same manager has the last first-round pick and first reverse-
                # round pick. The already-rendered heading makes a manual
                # refresh appear complete before its actual response arrives.
                expect_pick(page, turn + 1)
                page.locator('#searchF').fill(name)
                page.evaluate("""() => {
                  const real=window.requestData;
                  window.__holdDraftView=true;
                  window.requestData=(...args)=>{
                    if(window.__holdDraftView && args[0]==='scope_club' &&
                        args[1].act==='view' && document.querySelector('#fmsg')?.textContent==='Connecting…'){
                      window.__holdDraftView=false;
                      return new Promise((resolve,reject)=>{
                        window.__releaseDraftView=(fail)=>fail?reject(Error('Synthetic failed view')):resolve(real(...args));
                      });
                    }
                    return real(...args);
                  };
                }""")
                picks_before = sum(a=='pick' for a,_ in fixture.calls)
                page.locator('#reloadF').click()
                page.wait_for_function("typeof window.__releaseDraftView === 'function'")
                expect_pick(page, turn + 1)
                expect(page.locator('#pF0')).to_be_disabled()
                expect(page.locator('#searchF')).to_be_disabled()
                expect(page.locator('#searchF')).to_have_value(name)
                # Failed refresh re-enables the exact existing controls and
                # preserves the current search, without sending a pick.
                page.evaluate("window.__releaseDraftView(true); window.__releaseDraftView=null")
                expect(page.locator('#fmsg')).to_contain_text('Could not load this league')
                expect(page.locator('#pF0')).to_be_enabled()
                expect(page.locator('#searchF')).to_have_value(name)
                assert sum(a=='pick' for a,_ in fixture.calls)==picks_before
                # Retry with another delayed response; selection waits until
                # the refreshed room has actually been rendered.
                page.evaluate("window.__holdDraftView=true")
                page.locator('#reloadF').click()
                page.wait_for_function("typeof window.__releaseDraftView === 'function'")
                expect(page.locator('#pF0')).to_be_disabled()
                page.evaluate("window.__releaseDraftView(false); window.__releaseDraftView=null")
                expect(page.locator('#pF0')).to_be_enabled()
                expect(page.locator('#searchF')).to_have_value(name)
            else:
                page.locator('#reloadF').click()
                expect_pick(page, turn + 1)
                expect(page.locator('#pF0')).to_be_visible()
                page.locator('#searchF').fill(name)
            expect(page.locator('#pF0')).to_be_enabled()
            page.locator('#pF0').click()
            expect_pick(page, turn + 2)
            expect(page.locator('#actionF')).to_contain_text(name)
            if turn == size:
                assert sum(a=='pick' for a,_ in fixture.calls)==picks_before+1
                assert fixture.data['picks'][-1]==name
        assert len(fixture.data['picks']) == size + 1
        assert len(set(fixture.data['picks'])) == size + 1

        # An exported encrypted key is restored in a fresh context with no
        # shared browser storage. Wrong passphrase must leave its key unchanged.
        commissioner.locator('#backF').click()
        commissioner.get_by_text('Manager account · backup & restore', exact=True).click()
        test_pass = 'synthetic-fixture-passphrase'
        commissioner.locator('#phraseGM').fill(test_pass)
        with tempfile.TemporaryDirectory() as td:
            backup = Path(td) / 'Our-GM-backup.gm'
            with commissioner.expect_download() as download:
                commissioner.locator('#exportGM').click()
            download.value.save_as(backup)
            assert backup.stat().st_size == 108
            assert keys[0].encode() not in backup.read_bytes(), 'export included a plaintext manager key'
            recovered = open_device(browser, base, fixture, 390, errors, contexts)
            fresh_key = recovered.evaluate('localStorage.getItem("scopeManager")')
            assert fresh_key not in keys
            recovered.get_by_text('Manager account · backup & restore', exact=True).click()
            recovered.locator('#fileGM').set_input_files(str(backup))
            recovered.locator('#phraseGM').fill('incorrect-passphrase')
            recovered.locator('#importGM').click()
            expect(recovered.locator('#fmsg')).to_contain_text('Check your passphrase')
            assert recovered.evaluate('localStorage.getItem("scopeManager")') == fresh_key
            recovered.locator('#phraseGM').fill(test_pass)
            recovered.locator('#importGM').click()
            expect(recovered.locator('#directoryGM')).to_contain_text('Independent QA league')
            assert recovered.evaluate('localStorage.getItem("scopeManager")') == keys[0]
            recovered.locator('#visit0').click()
            assert_stage(recovered, 'draft')
            expect(recovered.locator('#fantasyRoom')).to_contain_text('Commissioner ★ (you)')
            expect(recovered.locator('#actionF')).to_contain_text('Fixture Player 01')
            expect(recovered.locator('#actionF')).to_contain_text(f'Fixture Player {size + 1:02}')
            # Only the commissioner can delete, after exact-title confirmation.
            expect(pages[1].locator('#deleteGM')).to_have_count(0)
            expect(pages[1].locator('#gmRole')).to_contain_text('Team manager')
            expect(pages[1].locator('#deleteActionGM')).to_have_count(0)
            expect(recovered.locator('#gmRole')).to_contain_text('Commissioner')
            # Reopen the current league from the lobby using the recovered key.
            recovered.locator('#backF').click()
            expect(recovered.locator('#directoryGM')).to_contain_text('Independent QA league')
            recovered.locator('#visit0').click()
            expect(recovered.locator('#deleteActionGM')).to_be_visible()
            recovered.locator('#deleteActionGM').click()
            expect(recovered.locator('#deletePanelGM')).to_have_attribute('open','')
            expect(recovered.locator('#deleteGM')).to_be_disabled()
            recovered.locator('#deleteTitleGM').fill('Wrong name')
            expect(recovered.locator('#deleteGM')).to_be_disabled()
            assert not any(a=='delete_league' for a,_ in fixture.calls)
            recovered.locator('#deleteTitleGM').fill('Independent QA league')
            expect(recovered.locator('#deleteGM')).to_be_enabled()
            # A real changed draft response must not erase the active confirmation.
            fixture.data['notice']='Synthetic refresh while confirmation is open'
            recovered.bring_to_front()
            recovered.evaluate("document.dispatchEvent(new Event('visibilitychange'))")
            expect(recovered.locator('#fmsg')).to_contain_text('Your deletion confirmation has been preserved.',timeout=15000)
            expect(recovered.locator('#deleteTitleGM')).to_have_value('Independent QA league')
            expect(recovered.locator('#deleteGM')).to_be_enabled()
            recovered.locator('#deleteGM').click()
            expect(recovered.locator('#newL')).to_be_visible()
            expect(recovered.locator('#fmsg')).to_contain_text('League deleted')
            assert fixture.data is None
            assert len([a for a,_ in fixture.calls if a=='delete_league'])==1
            assert fixture.room not in recovered.evaluate("JSON.parse(localStorage.getItem('scLeagues'+%r)||'{}')" % sport)
            # Another signed-in device with the deleted open league detects it
            # on refresh and removes only its stale local league entry.
            other=pages[1]
            other.bring_to_front()
            other.evaluate("document.dispatchEvent(new Event('visibilitychange'))")
            expect(other.locator('#newL')).to_be_visible(timeout=12000)
            assert fixture.room not in other.evaluate("JSON.parse(localStorage.getItem('scLeagues'+%r)||'{}')" % sport)
        assert not errors, errors
        print(f'PASS {sport}: {size} independent managers; lobby, commissioner permissions, automatic turn refresh, protected unsent input, snake draft, protected cross-device recovery, commissioner-only deletion, other-device stale cache cleanup.', flush=True)
    finally:
        for context in contexts:
            context.close()


if __name__ == '__main__':
    server = ThreadingHTTPServer(('127.0.0.1', 0), Quiet)
    threading.Thread(target=server.serve_forever, daemon=True).start()
    try:
        with sync_playwright() as playwright:
            browser = playwright.chromium.launch(executable_path=os.getenv('CHROMIUM_PATH'))
            try:
                for sport, size in [('NBA', 4), ('NFL', 2)]:
                    check(browser, f'http://127.0.0.1:{server.server_port}/', sport, size)
            finally:
                browser.close()
    finally:
        server.shutdown()
