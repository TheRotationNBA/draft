"""Exercise live/finished/scheduled game cards, news, shared boxscore and all public surfaces."""
import os, threading
from datetime import datetime, timedelta, timezone
from zoneinfo import ZoneInfo
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from playwright.sync_api import sync_playwright

def check(browser, root, width):
    now=datetime.now(timezone.utc).replace(hour=17,minute=0,second=0,microsecond=0)
    stamp=now.isoformat()
    today=now.astimezone(ZoneInfo('America/New_York')).date()
    older=(today-timedelta(days=30)).isoformat()
    today_s=today.isoformat()
    yesterday=(today-timedelta(days=1)).isoformat()
    tomorrow=(today+timedelta(days=1)).isoformat()
    def game(id,s,a,b,phase,sa,sb,day=today_s):
        return dict(id=id,s=s,a=a,b=b,phase=phase,sa=sa,sb=sb,tip=day+'T20:00:00Z',checked=stamp,detail='Q3 · 5:12' if phase=='in' else 'Final')
    games=[game('1001','NBA','DEN','BOS','post',112,106),game('1002','NFL','DAL','PHI','in',21,17),game('1003','NBA','NYK','LAL','pre',None,None,tomorrow)]
    historical=game('1004','NBA','MIA','ORL','post',105,101,older)
    previous=game('1005','NBA','DEN','PHX','post',110,107,yesterday)
    all_data=games+[historical,previous]
    news=[dict(league='nba',publisher='NBA.com',topic='site:nba.com',title='Denver roster update',link='https://news.google.com/rss/articles/test1',posted=stamp),dict(league='nfl',publisher='NFL.com',topic='site:nfl.com',title='Football injury report',link='https://news.google.com/rss/articles/test2',posted=stamp),dict(league='nba',publisher='ESPN',topic='site:espn.com',title='Basketball preview',link='https://news.google.com/rss/articles/test3',posted=stamp)]
    page=browser.new_page(viewport={'width':width,'height':900},has_touch=width<600)
    # Anchor browser wall time to the fixture's midday, but preserve elapsed time and real animation timers.
    # This makes the New York calendar check deterministic even across midnight.
    page.add_init_script('''(start => { const NativeDate=Date, offset=start-NativeDate.now(); class FixtureDate extends NativeDate { constructor(...args){super(...(args.length?args:[NativeDate.now()+offset]))} static now(){return NativeDate.now()+offset} } window.Date=FixtureDate; })(%s);''' % int(now.timestamp()*1000))
    page.set_default_timeout(12000)
    errors=[]
    page.on('pageerror',lambda e:errors.append(str(e)))
    page.route('https://**',lambda route:route.abort())
    def feeds(route):
        url=route.request.url
        if url.endswith('/scope_arena'):
            return route.fulfill(json=dict(date=now.date().isoformat(),games=games,star=None,streak=0,votes=[],leaders=[],me={},tag='TEST'))
        if url.endswith('/scope_news'):return route.fulfill(json=news)
        return route.fulfill(status=503,json={'message':'Not part of sports desk fixture'})
    page.route('https://*.supabase.co/**',feeds)
    def box(route):
        id=route.request.url.split('event=')[-1]
        g=next(x for x in all_data if x['id']==id)
        a,b=[dict(team=dict(id=str(i),abbreviation=k),homeAway='away' if i==1 else 'home',score=str(sc),linescores=[dict(displayValue='24')]*4) for i,k,sc in [(1,g['a'],g['sa']),(2,g['b'],g['sb'])]]
        route.fulfill(json=dict(header=dict(id=id,competitions=[dict(competitors=[a,b],status=dict(type=dict(shortDetail='Final',completed=True)))]),boxscore=dict(teams=[dict(team=a['team'],statistics=[dict(name='rebounds',label='Rebounds',displayValue='42')]),dict(team=b['team'],statistics=[dict(name='rebounds',label='Rebounds',displayValue='39')])],players=[dict(team=a['team'],statistics=[dict(name='player stats',labels=['PTS'],athletes=[dict(athlete=dict(displayName='Test Player'),stats=['24'])])])])))
    page.route('https://site.api.espn.com/**/summary?event=*',box)
    def scoreboard(route):
        url=route.request.url
        day=url.split('dates=')[1].split('&')[0]
        sport='NBA' if '/nba/' in url else 'NFL'
        rows=[g for g in all_data if g['s']==sport and g['tip'][:10].replace('-','')==day]
        events=[]
        for g in rows:
            sides=[dict(homeAway=side,team=dict(abbreviation=k),score=str(sc) if sc is not None else None) for side,k,sc in [('away',g['a'],g['sa']),('home',g['b'],g['sb'])]]
            events.append(dict(id=g['id'],date=g['tip'],competitions=[dict(date=g['tip'],competitors=sides,status=dict(type=dict(state=g['phase'],completed=g['phase']=='post',shortDetail=g['detail'])))]))
        route.fulfill(json=dict(events=events))
    page.route('https://site.api.espn.com/**/scoreboard?*',scoreboard)
    paths=['football.html#home','football.html?hub=competition#home','football.html?hub=gm-universe#home','football.html?hub=our-gm#home','football.html?hub=community#home','football.html?hub=cinema#home','index.html?sport=basketball','football.html#draft','playbook.html?view=Franchise%20Takeover','standings.html']
    # All hubs have their own URL; the 320px home-hub checks cover every dedicated layout as well.
    if width==320:paths=['football.html#home','playbook.html?view=Franchise%20Takeover','standings.html']
    for path in paths:
        page.goto(root+path,wait_until='domcontentloaded')
        d=page.locator('.rotationDesk:visible')
        d.wait_for()
        assert d.count()==1,path
        d.locator('.rd-game').first.wait_for()
        if page.locator('#scopePopup[open]').count():
            page.locator('#scopePopup #scopeLater').click()
        assert d.get_by_role('link',name='Standings & stats ↗').is_visible()
        assert d.get_by_role('button',name='All',exact=True).is_visible()
        assert d.get_by_role('button',name='Pause scoreboard',exact=True).is_visible()
        assert d.evaluate('(e)=>e.getBoundingClientRect().top<900'),(path,width)
        if 'index.html' in path or path=='football.html#draft':
            assert d.evaluate("(e)=>e.previousElementSibling.tagName==='HEADER'"),path
        assert d.get_by_label('Game date').input_value()==today_s
        assert d.locator('.rd-day[data-date="'+yesterday+'"]').count()==1
        assert d.locator('.rd-day[data-date="'+tomorrow+'"]').count()==1
        page.wait_for_function("(day)=>{const d=[...document.querySelectorAll('.rotationDesk')].find(e=>e.getClientRects().length);const r=d?.querySelector('.rd-rail'),g=[...r.children].find(e=>e.dataset.date===day);return r&&g&&Math.abs(r.scrollLeft-g.offsetLeft)<4}",arg=today_s)
        assert page.evaluate('document.documentElement.scrollWidth')<=width,(path,width,page.evaluate('document.documentElement.scrollWidth'))
        d.get_by_role('button',name='NBA',exact=True).click()
        assert d.locator('.rd-game[data-league="NFL"]').count()==0
        assert d.locator('.rd-day[data-date="'+today_s+'"] .rd-game').first.get_attribute('data-phase')=='post'
        assert d.get_by_role('button',name='Box score DEN at BOS').is_visible()
        if path in ('football.html#home','playbook.html?view=Franchise%20Takeover'):
            d.get_by_role('button',name='Box score DEN at BOS').click()
            bx=page.get_by_role('dialog',name='Game box score')
            bx.get_by_role('table',name='Score by quarter').wait_for()
            assert 'DEN 112' in bx.locator('#bxState').inner_text()
            bx.get_by_role('button',name='DEN players').click()
            bx.get_by_text('Test Player',exact=True).wait_for()
            bx.get_by_role('button',name='Close ×').click()
            d.get_by_role('button',name='All news',exact=True).click()
            nd=page.get_by_role('dialog',name='News & headlines')
            nd.get_by_role('link',name='Denver roster update').wait_for()
            nd.get_by_label('News league').select_option('NFL')
            nd.get_by_role('link',name='Football injury report').wait_for()
            nd.get_by_role('button',name='Close ×').click()
            # Calendar may reach games outside the recent cache, via a real-shaped ESPN response.
            d.get_by_label('Game date').fill(older)
            old=d.locator('.rd-day[data-date="'+older+'"]')
            old.get_by_role('button',name='Box score MIA at ORL').wait_for()
            old.get_by_role('button',name='Box score MIA at ORL').click()
            bx=page.get_by_role('dialog',name='Game box score')
            bx.get_by_role('table',name='Score by quarter').wait_for()
            assert 'MIA 105' in bx.locator('#bxState').inner_text()
            bx.get_by_role('button',name='Close ×').click()
            d.get_by_role('button',name='Today',exact=True).click()
            d.locator('.rd-day[data-date="'+yesterday+'"]').get_by_role('button',name='Box score DEN at PHX').wait_for()
            d.get_by_role('button',name='Previous game day',exact=True).click()
            assert d.get_by_label('Game date').input_value()==yesterday
            d.get_by_role('button',name='Today',exact=True).click()
            assert d.get_by_label('Game date').input_value()==today_s
            # Actual horizontal scroll reveals earlier and later dates.
            rail=d.locator('.rd-rail')
            rail.evaluate("(r,day)=>r.scrollLeft=[...r.children].find(e=>e.dataset.date===day).offsetLeft",yesterday)
            page.wait_for_function("(day)=>[...document.querySelectorAll('.rotationDesk')].find(e=>e.getClientRects().length).querySelector('input[type=date]').value===day",arg=yesterday)
            rail.evaluate("(r,day)=>r.scrollLeft=[...r.children].find(e=>e.dataset.date===day).offsetLeft",tomorrow)
            page.wait_for_function("(day)=>[...document.querySelectorAll('.rotationDesk')].find(e=>e.getClientRects().length).querySelector('input[type=date]').value===day",arg=tomorrow)
            d.get_by_role('button',name='Today',exact=True).click()
        d.get_by_role('button',name='NFL',exact=True).click()
        assert d.locator('.rd-game[data-league="NFL"]').count()==1
        assert 'Q3' in d.locator('.rd-game-status').inner_text()
        d.get_by_role('button',name='All',exact=True).click()
        assert d.locator('.rd-day[data-date="'+today_s+'"] .rd-game').count()==2
        assert d.evaluate('(e)=>e.scrollWidth<=e.clientWidth+1'),(path,width)
        print('PASS sports desk',width,path,flush=True)
    if width in (390,1440):
        # Enough actual-shaped fixtures to overflow the wide scoreboard.
        # Verify autonomous movement, pause, and the reduced-motion default.
        more=[game(str(1100+i),'NBA','SAS','HOU','pre',None,None) for i in range(12)]
        games.extend(more);all_data.extend(more)
        if width==390:
            news[0]['title']='A detailed basketball update: '+('The latest team coverage and playoff outlook, with changes to the roster and key player matchups. '*4)
        page.goto(root+'football.html#home',wait_until='domcontentloaded')
        d=page.locator('.rotationDesk:visible')
        d.locator('.rd-day[data-date="'+today_s+'"] .rd-game').nth(10).wait_for(state='attached')
        if width==390:
            assert page.evaluate("matchMedia('(hover: none)').matches")
            d.get_by_role('button',name='Pause scoreboard',exact=True).tap()
            d.get_by_role('button',name='Play scoreboard',exact=True).tap()
            # Touch can leave a scroll container focused even after Play.
            d.locator('.rd-rail').evaluate('e=>e.focus({preventScroll:true})')
        else:
            page.mouse.move(0,0)
        rail=d.locator('.rd-rail')
        rail.scroll_into_view_if_needed()
        page.wait_for_function("(day)=>{const r=document.querySelector('#home .rotationDesk .rd-rail'),g=[...r.children].find(e=>e.dataset.date===day);return r.scrollLeft>g.offsetLeft+8}",arg=today_s,timeout=12000)
        d.get_by_role('button',name='Pause scoreboard',exact=True).click()
        assert d.get_by_role('button',name='Play scoreboard',exact=True).get_attribute('aria-pressed')=='true'
        if width==390:
            wire=d.locator('.rd-wire')
            wire.scroll_into_view_if_needed()
            # Explicitly return to the long fixture headline and resume after a tap.
            headline=wire.locator('.rd-story')
            for _ in range(3):
                if 'A detailed basketball update' in headline.inner_text():break
                wire.get_by_role('button',name='Next headline',exact=True).tap()
            wire.get_by_role('button',name='Pause headlines',exact=True).tap()
            wire.get_by_role('button',name='Play headlines',exact=True).tap()
            headline.evaluate('e=>e.focus({preventScroll:true})')
            assert headline.evaluate("e=>e.classList.contains('rd-scroll') && e.querySelector('span').scrollHeight>e.clientHeight")
            assert headline.locator('span').evaluate("e=>getComputedStyle(e).animationName==='rdTickerMobile'")
            initial=headline.inner_text()
            page.wait_for_function("(text)=>document.querySelector('#home .rd-story').innerText!==text",arg=initial,timeout=12000)
            print('PASS touch scoreboard + long headline motion and rotation',flush=True)
        page.emulate_media(reduced_motion='reduce')
        page.reload(wait_until='domcontentloaded')
        assert page.locator('.rotationDesk:visible').get_by_role('button',name='Play scoreboard',exact=True).is_visible()
        print('PASS scoreboard auto-scroll, pause, reduced motion',flush=True)
    assert not errors,errors
    page.close()

if __name__=='__main__':
    server=ThreadingHTTPServer(('127.0.0.1',0),SimpleHTTPRequestHandler)
    threading.Thread(target=server.serve_forever,daemon=True).start()
    with sync_playwright() as pw:
        browser=pw.chromium.launch(executable_path=os.getenv('CHROMIUM_PATH'))
        for w in (320,390,1440):check(browser,f'http://127.0.0.1:{server.server_port}/',w)
        browser.close()
    server.shutdown()
