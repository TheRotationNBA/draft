"""Check dedicated destinations, the homepage media surface, and legacy deep links."""
import os, threading
from datetime import datetime, timezone
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from playwright.sync_api import sync_playwright

def check(browser, root, width):
    page=browser.new_page(viewport={'width':width,'height':900},has_touch=width<600)
    page.set_default_timeout(12000)
    page.route('https://**',lambda r:r.abort())
    headlines=[{'league':'nba' if n%2 else 'nfl','title':f'Fixture headline {n}: validated team coverage for a new game','publisher':'Fixture',
                'posted':datetime.now(timezone.utc).isoformat(),'link':f'https://news.google.com/rss/articles/fixture{n}'} for n in range(1,15)]
    page.route('**/rest/v1/rpc/scope_news',lambda r:r.fulfill(json=headlines,headers={'access-control-allow-origin':'*','access-control-allow-methods':'POST, OPTIONS','access-control-allow-headers':'apikey, authorization, content-type, x-client-info'}))
    errors=[]
    page.on('pageerror',lambda e:errors.append(str(e)))
    url=root+'football.html'
    page.goto(url+'#home')
    page.locator('#scopeHubs').wait_for()
    cards=page.locator('.scopeHubCard')
    assert cards.count()==4
    assert cards.locator('strong').all_text_contents()==['Competition Center','GM Universe','Our GM','Community']
    assert cards.locator('small').all_text_contents()==['Games & rankings','Career & franchise modes','Fantasy leagues','Members & challenges']
    assert page.locator('.scopeHubPanel:visible').count()==0
    for sel in ['.arena','.rotationDesk','#nickCorner','#magazines','.stories','#scopeAuthor','#endCredit','.scopeQuickFeature','.scopeStats']:
        assert page.locator('#home '+sel).is_visible(),sel
    assert 'Nick Torrey' in page.locator('#scopeAuthor').inner_text()
    assert page.locator('#home > .rd-brand-masthead .seal').get_attribute('src')=='./fullscope-fiesta.svg'
    assert page.locator('#home .arena .lane').count()==2
    assert page.locator('#home .fsMedia').is_visible()
    # Color accents must be distinct, while the original full-width dark canvas is retained.
    palette=page.evaluate("""() => ({
        canvas:getComputedStyle(document.body).backgroundColor,
        htmlCanvas:getComputedStyle(document.documentElement).backgroundColor,
        scoreboard:getComputedStyle(document.querySelector('#home .rotationDesk')).borderTopColor,
        hq:getComputedStyle(document.querySelector('#home .fsMedia')).borderTopColor,
        hubs:[...document.querySelectorAll('.scopeHubCard')].map(e=>getComputedStyle(e).borderTopColor)
    })""")
    assert palette['canvas']!='rgb(255, 255, 255)' and palette['htmlCanvas']!='rgb(255, 255, 255)',palette
    assert palette['scoreboard']=='rgb(255, 145, 71)',palette
    assert palette['hq']=='rgb(101, 242, 222)',palette
    assert palette['hubs']==['rgb(255, 145, 71)','rgb(197, 160, 255)','rgb(247, 93, 184)','rgb(169, 232, 121)'],palette
    # The approved hero treatment must render four illustrated, real routes
    # beneath the two HQ controls and franchise search, without changing data.
    coverage=page.locator('#home .fsCoverageCard')
    assert coverage.count()==4
    assert coverage.locator('.fsCoverageLabel').all_text_contents()==['NBA','NFL','OUR GM','COMMUNITY']
    links=coverage.evaluate_all('els=>els.map(e=>e.getAttribute("href"))')
    assert 'view=news&league=NBA' in links[0] and 'view=news&league=NFL' in links[1],links
    assert 'hub=our-gm#home' in links[2] and 'hub=community#home' in links[3],links
    assert coverage.evaluate_all("els=>els.every(e=>getComputedStyle(e).backgroundImage.includes('hq-card-backgrounds.webp') && e.getBoundingClientRect().width>100 && e.getBoundingClientRect().height>=85 && getComputedStyle(e, ':after').content==='none')"),width
    assert page.locator('#home .fsMediaControls button').all_text_contents()==['Top stories','Season leaders']
    assert page.locator('#home .rd-brand-masthead').evaluate("e=>getComputedStyle(e,'::before').content!=='none' && getComputedStyle(e,'::after').content!=='none'")
    if width>=1051:
        assert page.locator('#home .fsCoverage').evaluate("(e)=>new Set([...e.children].map(c=>Math.round(c.getBoundingClientRect().top))).size===1")
        assert page.locator('#home .fsBroadcastDock').is_visible()
        assert page.locator('#home .fsBroadcastDock').bounding_box()['y'] < page.locator('#home .fsCoverage').bounding_box()['y']
        assert page.locator('#home > .rd-brand-masthead').bounding_box()['height']<150
    shortcuts=page.locator('#home .fsMediaQuick a')
    assert shortcuts.count()==4
    assert shortcuts.evaluate_all("els=>els.every(e=>e.getBoundingClientRect().height<=80 && getComputedStyle(e, ':after').content==='none')"),width
    assert page.locator('#home .fsMedia').get_by_role('link',name='Explore HQ',exact=True).is_visible()
    assert page.locator('#home .fsMedia').get_by_role('heading',name='The Full Scope HQ',exact=True).is_visible()
    assert page.get_by_role('link',name='Full Scope HQ',exact=True).is_visible()
    assert page.locator('#home .fsMedia a[href*="view=teams"]').count()==3
    page.wait_for_function("document.querySelectorAll('#home .fsLeaderItem').length >= 18")
    for league in ('NBA','NFL'):
        leaderrail=page.get_by_role('region',name='Scrollable '+league+' season leaders')
        assert leaderrail.evaluate('e=>e.scrollHeight>e.clientHeight && e.clientHeight>0')
        assert leaderrail.locator('.fsLeaderItem').count()>=8
    leaderpause=page.get_by_role('button',name='Pause season leaders',exact=True)
    leaderpause.click()
    assert page.get_by_role('button',name='Play season leaders',exact=True).is_visible()
    leaderrail.evaluate('e=>e.scrollTop=e.scrollHeight')
    assert leaderrail.evaluate('e=>e.scrollTop>0')
    page.get_by_role('button',name='Play season leaders',exact=True).click()
    assert leaderpause.is_visible()
    if width==390:
        # Verify timer-driven motion on both touch leaderboards after Pause/Play.
        for league in ('NBA','NFL'):
            r=page.get_by_role('region',name='Scrollable '+league+' season leaders')
            leaderpause.tap()
            r.evaluate('e=>e.scrollTop=0')
            page.get_by_role('button',name='Play season leaders',exact=True).tap()
            r.scroll_into_view_if_needed()
            r.evaluate('e=>e.focus({preventScroll:true})')
            page.wait_for_function("(name)=>Array.from(document.querySelectorAll('.fsLeaderRows')).find(e=>e.getAttribute('aria-label')==='Scrollable '+name+' season leaders').scrollTop>3",arg=league,timeout=12000)
        print('PASS touch NBA and NFL season leader motion',flush=True)
    assert 'passing yards' in page.locator('.fsLeaderItem[data-category=passingYards]').text_content().casefold()
    assert 'points per game' in page.locator('.fsLeaderItem[data-category=pointsPerGame]').text_content().casefold()
    assert page.locator('#home .fsDaily').get_attribute('href').endswith('competition=Daily%20Challenge#home')
    first_story=page.locator('.fsFeaturedLink strong').inner_text()
    page.get_by_role('button',name='Next featured story').click()
    assert page.locator('.fsFeaturedLink strong').inner_text()!=first_story
    if width==390:
        featured=page.locator('.fsFeatured')
        page.get_by_role('button',name='Pause featured stories').tap()
        page.get_by_role('button',name='Play featured stories').tap()
        featured.scroll_into_view_if_needed()
        featured.locator('.fsFeaturedLink').evaluate('e=>e.focus({preventScroll:true})')
        first=featured.locator('.fsFeaturedCount').inner_text()
        page.wait_for_function("(count)=>document.querySelector('.fsFeaturedCount').innerText!==count",arg=first,timeout=12000)
        print('PASS touch featured article rotation',flush=True)
    # All nine actual article links rotate, wrap and use the shared publication catalog.
    feature=page.locator('.fsFeatured')
    page.get_by_role('button',name='Pause featured stories').click()
    assert feature.locator('.fsFeaturedCount').inner_text().endswith(' / 9')
    initial=feature.locator('.fsFeaturedLink').get_attribute('href')
    seen=set()
    for _ in range(9):
        href=feature.locator('.fsFeaturedLink').get_attribute('href')
        seen.add(href)
        if href.endswith('/the-art-of-the-comeback'):
            assert feature.locator('.fsFeaturedLink strong').inner_text()=='The Art of the Comeback'
            assert feature.locator('.fsFeaturedPhoto').get_attribute('src').endswith('/kyrie-irving.webp')
        page.get_by_role('button',name='Next featured story').click()
    assert len(seen)==9 and 'https://thefullscope.substack.com/p/the-art-of-the-comeback' in seen
    assert feature.locator('.fsFeaturedLink').get_attribute('href')==initial
    assert page.locator('.stories .tile').first.get_attribute('href').endswith('/the-art-of-the-comeback')
    page.get_by_role('button',name='Play featured stories').click()
    page.get_by_role('searchbox',name='Find a franchise').fill('Patriots')
    page.locator('.fsSearchResult').wait_for()
    assert 'new england patriots' in page.locator('.fsSearchResult').text_content().casefold()
    page.get_by_role('searchbox',name='Find a franchise').fill('')
    storyrail=page.locator('#fs-top-stories .fsMediaList')
    storyrail.locator('.fsMediaStory').nth(5).wait_for(state='attached')
    assert storyrail.evaluate('e=>e.scrollHeight>e.clientHeight && e.clientHeight>0')
    pause=page.get_by_role('button',name='Pause top stories',exact=True)
    pause.click();assert page.get_by_role('button',name='Play top stories',exact=True).is_visible()
    storyrail.evaluate('e=>e.scrollTop=e.scrollHeight')
    assert storyrail.evaluate('e=>e.scrollTop>0')
    page.get_by_role('button',name='Play top stories',exact=True).click()
    assert pause.is_visible()
    if width==390:
        pause.tap()
        storyrail.evaluate('e=>e.scrollTop=0')
        page.get_by_role('button',name='Play top stories',exact=True).tap()
        storyrail.scroll_into_view_if_needed()
        storyrail.evaluate('e=>e.focus({preventScroll:true})')
        page.wait_for_function("document.querySelector('#fs-top-stories .fsMediaList').scrollTop>3",timeout=12000)
        print('PASS touch Top Stories motion',flush=True)
    page.locator('#fs-top-stories').get_by_role('button',name='NFL',exact=True).click()
    assert page.locator('#fs-top-stories').get_by_role('button',name='NFL',exact=True).get_attribute('aria-pressed')=='true'
    assert page.locator('#home > .nrShelf').is_hidden()
    assert page.locator('#home > #scopeCompetition').count()==0
    assert page.locator('#home > #fantasyLeagues').count()==0
    assert page.locator('#home > .gm').count()==0
    assert page.locator('#home .scopeStat').count()==4 or page.locator('#home .scopeStatsGrid').is_visible()
    page.wait_for_function("document.querySelectorAll('#home .scopeStat time').length===4")
    assert page.locator('.scopeStats').get_by_role('link',name='NBA standings ↗').is_visible()
    assert page.locator('#scopeHubs a[href*="playbook.html?view="]').count()==35
    def fits():
        assert page.evaluate('document.documentElement.scrollWidth')<=width, (width,page.url,page.evaluate('document.documentElement.scrollWidth'))
        assert page.locator('#scopeHubs').evaluate('(e)=>e.scrollWidth<=e.clientWidth+1'), (width,page.url)
    fits()
    destinations=['competition','gm-universe','our-gm','community']
    for key in destinations:
        page.locator('#hubCard-'+key).click()
        page.wait_for_url('**?hub='+key+'#home')
        panel=page.locator('#hubPanel-'+key)
        panel.wait_for(state='visible')
        assert panel.is_visible()
        assert page.locator('#home .rotationDesk').is_visible()
        assert page.locator('.scopeHubPanel:visible').count()==1
        assert page.locator('.scopeHubGrid').is_hidden()
        assert page.locator('.scopeDestinationHero h1').is_visible()
        assert page.locator('nav.scopeDestinationNav a[aria-current=page]').count()==1
        assert page.locator('nav.scopeDestinationNav a').first.evaluate("e=>getComputedStyle(e,':after').content==='none' && e.getBoundingClientRect().height < 60")
        for sel in ['.arena','.wire','.fsScores','#magazines','.stories','#scopeAuthor','.scopeQuickFeature','.scopeStats']:
            assert page.locator('#home '+sel).is_hidden(),(key,sel)
        assert panel.evaluate('(e)=>e.scrollWidth<=e.clientWidth+1'),key
        fits()
        if key=='competition':
            assert panel.get_by_role('button',name='Daily Challenge',exact=True).is_visible()
            assert panel.locator('.quoteCard').count()==2
            assert panel.get_by_role('link',name='NBA trivia',exact=True).is_visible()
            panel.get_by_role('button',name='Daily Challenge',exact=True).click()
            page.locator('#scDialog[open]').wait_for()
            page.locator('#scDialog').get_by_role('button',name='Close ×',exact=True).click()
            page.locator('#scDialog[open]').wait_for(state='hidden')
        if key=='gm-universe':
            assert panel.get_by_role('link',name='NBA rebuild',exact=True).is_visible()
            assert panel.get_by_role('link',name='Franchise Takeover',exact=True).is_visible()
            panel.get_by_role('button',name='GM Legacy Mode',exact=True).click()
            page.locator('#scDialog[open]').wait_for()
            page.locator('#scDialog').get_by_role('button',name='Close ×',exact=True).click()
            page.locator('#scDialog[open]').wait_for(state='hidden')
        if key=='our-gm':
            assert panel.get_by_role('link',name='Fantasy Basketball →',exact=True).is_visible()
            assert panel.get_by_role('link',name='Fantasy Football →',exact=True).is_visible()
            assert panel.locator('#myGMdoor').is_visible()
        if key=='community':
            assert panel.get_by_role('button',name='Head-to-Head',exact=True).is_visible()
            assert panel.get_by_role('link',name='Friends & Challenges',exact=True).is_visible()
            page.reload()
            panel.wait_for(state='visible')
        home_link=page.locator('nav.scopeDestinationNav').get_by_role('link',name='Return to homepage',exact=True)
        assert home_link.evaluate('(e)=>{const r=e.getBoundingClientRect();return r.left>=0&&r.right<=innerWidth}'),home_link.bounding_box()
        home_link.click()
        print('PASS destination',key,width,flush=True)
        page.wait_for_url('**/football.html#home')
        page.locator('.scopeHubGrid').wait_for(state='visible')
        assert page.locator('#home .rotationDesk').is_visible()
    # Legacy cinema URL and the storefront keep all games, including Script Flip.
    page.get_by_role('link',name='Explore movie games & cinema challenges →',exact=True).click()
    page.wait_for_url('**?hub=cinema#home')
    page.locator('#hubPanel-cinema').wait_for(state='visible')
    assert page.locator('#movieStrip a[href*="playbook.html?view="]').count()==6
    assert page.locator('#movieStrip .movieQuotes button').count()==1
    assert page.locator('#movieStart').is_visible()
    assert page.locator('.scopeDestinationHero img').get_attribute('src')=='./end-credit-takes.svg'
    fits()
    page.goto(url+'?movies=1#home')
    page.locator('#hubPanel-cinema').wait_for(state='visible')
    page.locator('nav.scopeDestinationNav').get_by_role('link',name='Return to homepage',exact=True).click()
    page.locator('.scopeTop').get_by_role('link',name='Movies',exact=True).click()
    page.wait_for_url('**?hub=cinema#home')
    page.locator('#hubPanel-cinema').wait_for(state='visible')
    page.locator('nav.scopeDestinationNav').get_by_role('link',name='The Rotation',exact=True).click()
    page.wait_for_url('**?hub=magazines#home')
    page.locator('.scopeDestinationHero h1').filter(has_text='The Rotation').wait_for(state='visible')
    assert page.locator('#magazines').is_visible()
    assert page.locator('.stories').is_visible()
    assert page.locator('#scopeHubs').get_by_role('link',name='Interactive Magazine',exact=True).is_visible()
    assert page.locator('#home .arena').is_hidden()
    fits()
    page.locator('nav.scopeDestinationNav').get_by_role('link',name='Meet Nick Torrey',exact=True).click()
    page.wait_for_url('**?hub=about#home')
    page.locator('.scopeDestinationHero h1').filter(has_text='Meet Nick Torrey').wait_for(state='visible')
    assert page.locator('#scopeAuthor').is_visible()
    assert page.locator('#endCredit').is_visible()
    assert page.locator('#home .arena').is_hidden()
    fits()
    page.locator('nav.scopeDestinationNav').get_by_role('link',name='Return to homepage',exact=True).click()
    page.locator('#home [data-fantasy]').click()
    page.wait_for_url('**?hub=our-gm#home')
    page.locator('#hubPanel-our-gm').wait_for(state='visible')
    page.goto(url+'?hub=competition&competition=Daily%20Challenge#home')
    page.locator('#scDialog[open]').wait_for()
    assert page.locator('#hubPanel-competition').is_visible()
    page.locator('#scDialog').get_by_role('button',name='Close ×',exact=True).click()
    page.locator('#scDialog[open]').wait_for(state='hidden')
    page.go_back()
    page.wait_for_url('**?hub=our-gm#home')
    page.locator('#hubPanel-our-gm').wait_for(state='visible')
    assert not errors,errors
    page.close()
    print('PASS dedicated hubs, home sports wire/scores/stats/branding, 35 Playbook routes, deep links, original handlers, cinema, magazines, About:',width)

if __name__=='__main__':
    server=ThreadingHTTPServer(('127.0.0.1',0),SimpleHTTPRequestHandler)
    threading.Thread(target=server.serve_forever,daemon=True).start()
    with sync_playwright() as pw:
        browser=pw.chromium.launch(executable_path=os.getenv('CHROMIUM_PATH'))
        for width in (320,390,1440):check(browser,f'http://127.0.0.1:{server.server_port}/',width)
        browser.close()
    server.shutdown()

