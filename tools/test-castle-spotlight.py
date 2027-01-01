"""Fixture-only browser checks for the real licensed Castle homepage spotlight."""
from playwright.sync_api import sync_playwright, expect
from urllib.parse import urljoin, urlparse, parse_qs
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
import os, threading, struct
ROOT=Path(__file__).resolve().parents[1]
PHOTO=ROOT/'assets/stephon-castle-2026.png'
raw=PHOTO.read_bytes()
assert raw[:8]==b'\x89PNG\r\n\x1a\n' and struct.unpack('>II',raw[16:24])==(464,619)
class Quiet(SimpleHTTPRequestHandler):
    def log_message(self,*_):pass
    def __init__(self,*args,**kwargs):super().__init__(*args,directory=str(ROOT),**kwargs)
server=ThreadingHTTPServer(('127.0.0.1',0),Quiet)
threading.Thread(target=server.serve_forever,daemon=True).start()
base=f'http://127.0.0.1:{server.server_port}/'
try:
    with sync_playwright() as pw:
        browser=pw.chromium.launch(executable_path=os.getenv('CHROMIUM_PATH'))
        for width in (320,390,1440):
            print('Cinematic viewport',width,flush=True)
            page=browser.new_page(viewport={'width':width,'height':900},has_touch=width<600,service_workers='block')
            page.emulate_media(reduced_motion='reduce')
            page.route('https://**',lambda r:r.abort())
            errors=[]
            page.on('pageerror',lambda e:errors.append(str(e)))
            page.goto(base+'football.html#home',wait_until='domcontentloaded')
            card=page.locator('#castleSpotlight')
            expect(card).to_be_visible()
            expect(card.get_by_role('heading',name='Stephon Castle',exact=True)).to_be_visible()
            scoreboard=page.locator('#home .rotationDesk')
            coverage=page.locator('#home .fsCoverage')
            assert scoreboard.is_visible() and coverage.is_visible()
            masthead=page.locator('#home > .rd-brand-masthead')
            wash=masthead.locator('.fsCastleMastheadWash')
            expect(wash).to_have_count(1)
            expect(wash).to_have_attribute('aria-hidden','true')
            assert wash.evaluate("""e=>{const s=getComputedStyle(e),r=e.getBoundingClientRect(),p=e.parentElement.getBoundingClientRect();return s.backgroundImage.includes('stephon-castle-2026.png')&&s.position==='absolute'&&s.pointerEvents==='none'&&s.zIndex==='-1'&&Number(s.opacity)>=.3&&Number(s.opacity)<.4&&['100%','100% auto'].includes(s.backgroundSize)&&s.maskImage!=='none'&&r.width>=75&&r.width<=p.width*.46&&r.height>50&&r.left>=p.left&&r.right<=p.right+1}"""),(width,wash.evaluate("""e=>{const s=getComputedStyle(e),r=e.getBoundingClientRect(),p=e.parentElement.getBoundingClientRect();return {opacity:s.opacity,backgroundSize:s.backgroundSize,position:s.position,z:s.zIndex,width:r.width,parentWidth:p.width,height:r.height,left:r.left,parentLeft:p.left,right:r.right,parentRight:p.right}}"""))
            assert masthead.locator('.seal').is_visible() and masthead.locator('.tag h1').is_visible()
            if width>=1051:assert masthead.bounding_box()['height']<150
            # Approved cinematic stage puts featured story alongside spotlight on desktop, before original coverage.
            hero=page.locator('#sports-hq .fsFeatured')
            dock=page.locator('#sports-hq .fsBroadcastDock')
            highlights=page.locator('#fs-highlights')
            assert hero.is_visible() and dock.is_visible() and highlights.is_visible()
            assert hero.evaluate("e=>e.parentElement.classList.contains('fsBroadcastGrid')")
            assert hero.locator('.fsFeaturedPhoto').get_attribute('src').endswith('/kyrie-irving.webp')
            assert dock.locator('a').count()==4
            assert dock.locator('a').evaluate_all("els=>els.every(e=>{let r=e.getBoundingClientRect(),p=e.parentElement.getBoundingClientRect(),s=getComputedStyle(e);return r.width>=100&&r.height>=44&&r.left>=p.left-1&&r.right<=p.right+1&&s.visibility==='visible'&&s.opacity==='1'})")
            assert dock.locator('a').evaluate_all("els=>new Set(els.map(e=>Math.round(e.getBoundingClientRect().x)+','+Math.round(e.getBoundingClientRect().y))).size===4")
            assert highlights.locator('.fsHighlightCard').count()==5
            assert highlights.locator('.fsHighlightCard').evaluate_all("els=>els.map(e=>e.dataset.league).join(',')==='NBA,NBA,NBA,NFL,NFL'")
            assert highlights.get_by_role('link',name='Watch Dallas Cowboys vs. Jaguars — official source').get_attribute('href')=='https://www.nfl.com/videos/game-highlights-jaguars-vs-cowboys-week-16'
            assert highlights.locator('.fsHighlightCard').evaluate_all("els=>els.every(e=>(e.hostname==='www.nba.com'||e.hostname==='www.nfl.com')&&e.target==='_blank'&&e.rel.includes('noopener'))")
            assert highlights.locator('iframe,video,audio').count()==0
            assert card.locator('.fsSpursChoices img').count()==3
            page.wait_for_function("[...document.querySelectorAll('.fsSpursThumb')].every(i=>i.complete&&i.naturalWidth>0)")
            hb=hero.bounding_box();cb=card.bounding_box()
            if width>=1051:
                assert abs(hb['y']-cb['y'])<3 and hb['x']+hb['width']<=cb['x']+1,(width,hb,cb)
            else:assert hb['y']+hb['height']<=cb['y']+1,(width,hb,cb)
            assert dock.bounding_box()['y']>=cb['y']+cb['height']-1
            assert coverage.bounding_box()['y']>=dock.bounding_box()['y']+dock.bounding_box()['height']-1
            card.scroll_into_view_if_needed()
            img=card.locator('.fsCastlePhoto')
            expect(img).to_be_visible()
            page.wait_for_function("document.querySelector('#castleSpotlight .fsCastlePhoto').complete && document.querySelector('#castleSpotlight .fsCastlePhoto').naturalWidth===464")
            min_photo_width=85 if width==320 else 105 if width==390 else 170
            assert img.bounding_box()['width']>=min_photo_width and img.bounding_box()['height']>=min_photo_width,(width,img.bounding_box())
            expect(card).to_contain_text('Petsbikes / Wikimedia Commons')
            expect(card).to_contain_text('cropped by Wcamp9')
            expect(card.get_by_role('link',name='CC BY-SA 4.0')).to_have_attribute('href','https://creativecommons.org/licenses/by-sa/4.0/')
            expect(card.get_by_role('link',name='Petsbikes / Wikimedia Commons')).to_have_attribute('href','https://commons.wikimedia.org/wiki/File:Stephon_Castle_in_2026_Western_Conference_Finals_(cropped).jpg')
            route=card.get_by_role('link',name='View Castle’s player profile ↗').get_attribute('href')
            params=parse_qs(urlparse(route).query)
            assert params=={'view':['player'],'league':['NBA'],'team':['SAS'],'name':['Stephon Castle'],'id':['4845367']}
            assert page.evaluate('document.documentElement.scrollWidth<=innerWidth+1'),('home overflow',width)
            assert card.evaluate('e=>e.scrollWidth<=e.clientWidth+1'),('card overflow',width)
            expect(card.get_by_role('button',name='Play Spurs spotlight')).to_be_visible()
            expect(card.get_by_role('button',name='Show Stephon Castle')).to_have_attribute('aria-pressed','true')
            for name,player_id,filename,credit,license in [
                ('Victor Wembanyama','5104157','victor-wembanyama-2025.jpg','Daiei Onoguchi / Wikimedia Commons','CC BY 4.0'),
                ('Dylan Harper','5037871','dylan-harper-2026.jpg','Petsbikes / Wikimedia Commons','CC BY-SA 4.0'),
            ]:
                card.get_by_role('button',name='Next Spurs spotlight player').click()
                expect(card.get_by_role('heading',name=name,exact=True)).to_be_visible()
                expect(card.get_by_role('button',name='Show '+name)).to_have_attribute('aria-pressed','true')
                page.wait_for_function("(src)=>{const i=document.querySelector('#castleSpotlight .fsCastlePhoto');return i.complete&&i.naturalWidth>400&&i.src.endsWith(src)}",arg=filename)
                expect(card.locator('figcaption')).to_contain_text(credit)
                expect(card.locator('figcaption')).to_contain_text(license)
                other_route=card.locator('.fsCastlePrimary').get_attribute('href')
                assert parse_qs(urlparse(other_route).query)=={'view':['player'],'league':['NBA'],'team':['SAS'],'name':[name],'id':[player_id]}
                if width==390:
                    profile=browser.new_page(viewport={'width':390,'height':900},service_workers='block')
                    profile.route('https://**',lambda r:r.abort())
                    profile.goto(urljoin(base,other_route),wait_until='domcontentloaded')
                    expect(profile.get_by_role('heading',name=name,exact=True)).to_be_visible(timeout=18000)
                    profile.close()
            # Swipe/controls cycle rather than replacing the original spotlight.
            card.get_by_role('button',name='Next Spurs spotlight player').click()
            expect(card.get_by_role('heading',name='Stephon Castle',exact=True)).to_be_visible()
            card.get_by_role('button',name='Previous Spurs spotlight player').click()
            expect(card.get_by_role('heading',name='Dylan Harper',exact=True)).to_be_visible()
            card.get_by_role('button',name='Show Stephon Castle').click()
            expect(card.get_by_role('heading',name='Stephon Castle',exact=True)).to_be_visible()
            assert page.evaluate('document.documentElement.scrollWidth<=innerWidth+1'),('carousel overflow',width)
            assert card.evaluate('e=>e.scrollWidth<=e.clientWidth+1'),('carousel overflow',width)
            if width==390:
                # A horizontal touch gesture advances the spotlight; vertical touch stays available for page scrolling.
                figure=card.locator('figure')
                figure.dispatch_event('pointerdown',{'pointerType':'touch','pointerId':7,'clientX':190,'clientY':120,'bubbles':True})
                figure.dispatch_event('pointerup',{'pointerType':'touch','pointerId':7,'clientX':95,'clientY':125,'bubbles':True})
                expect(card.get_by_role('heading',name='Victor Wembanyama',exact=True)).to_be_visible()
                card.get_by_role('button',name='Show Stephon Castle').click()
                # Reduced motion defaults to paused; explicit play restarts carousel when visible.
                expect(card.get_by_role('button',name='Play Spurs spotlight')).to_be_visible()
                card.get_by_role('button',name='Play Spurs spotlight').click()
                expect(card.get_by_role('button',name='Pause Spurs spotlight')).to_be_visible()
                card.get_by_role('button',name='Pause Spurs spotlight').click()
                expect(card.get_by_role('button',name='Play Spurs spotlight')).to_be_visible()
            # Confirm the link actually opens the current player profile from
            # the site's snapshot even with every external network route blocked.
            if width==390:
                page.goto(urljoin(base,route),wait_until='domcontentloaded')
                expect(page.get_by_role('heading',name='Stephon Castle',exact=True)).to_be_visible(timeout=18000)
            assert not errors,errors
            page.close()
        # An unobstructed, visible spotlight automatically rotates in normal motion mode.
        auto=browser.new_page(viewport={'width':1440,'height':900},service_workers='block')
        auto.emulate_media(reduced_motion='no-preference')
        auto.route('https://**',lambda r:r.abort())
        auto.goto(base+'football.html#home',wait_until='domcontentloaded')
        card=auto.locator('#castleSpotlight')
        card.scroll_into_view_if_needed()
        auto.mouse.move(1,1)
        expect(card.get_by_role('heading',name='Victor Wembanyama',exact=True)).to_be_visible(timeout=18000)
        expect(card.get_by_role('heading',name='Dylan Harper',exact=True)).to_be_visible(timeout=18000)
        auto.close()
        browser.close()
finally:server.shutdown()
print('PASS all three licensed Spurs photos, carousel controls, reduced-motion pause, profile routes and 320/390/1440 sizing')
