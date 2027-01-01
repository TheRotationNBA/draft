from pathlib import Path
from contextlib import contextmanager
from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler
from threading import Thread
from functools import partial
from playwright.sync_api import sync_playwright
import os

ROOT = Path(__file__).resolve().parents[1]
class Handler(SimpleHTTPRequestHandler):
    def log_message(self, *_): pass

@contextmanager
def server():
    httpd = ThreadingHTTPServer(("127.0.0.1", 0), partial(Handler, directory=str(ROOT)))
    Thread(target=httpd.serve_forever, daemon=True).start()
    try: yield f"http://127.0.0.1:{httpd.server_port}/"
    finally: httpd.shutdown()

with server() as base, sync_playwright() as p:
    chromium = os.environ.get("CHROMIUM_BIN")
    browser = p.chromium.launch(executable_path=chromium or None, args=["--no-sandbox"])
    for width,height in ((1440,900),(390,844),(320,700)):
        page=browser.new_page(viewport={"width":width,"height":height},reduced_motion="reduce",is_mobile=width<700,has_touch=width<700)
        errors=[]
        page.on("pageerror",lambda exc: errors.append(str(exc)))
        page.route("**/*",lambda route: route.continue_() if route.request.url.startswith(base) else route.abort())
        page.goto(base+"scope-weekly-spotlight.html")
        card=page.locator(".swCard")
        assert card.locator("h3").inner_text()=="Eight ways to learn the game"
        assert page.get_by_role("button",name="Play rotation").is_visible()
        page.wait_for_function("document.querySelector('.swCard img')?.complete && document.querySelector('.swCard img')?.naturalWidth > 0")
        page.get_by_role("button",name="Next →",exact=True).click()
        assert card.locator("h3").inner_text()=="Find your next move"
        page.get_by_role("button",name="Weekly Spotlight",exact=True).click()
        assert card.locator("h3").inner_text()=="Stephon Castle: keep watching"
        assert card.get_by_role("link",name="CC BY-SA 4.0").get_attribute("href").startswith("https://creativecommons.org/")
        page.wait_for_function("document.querySelector('.swCard img')?.complete && document.querySelector('.swCard img')?.naturalWidth > 0")
        assert "id=4845367" in card.locator(".swPrimary").get_attribute("href")
        page.get_by_role("button",name="Next →",exact=True).click()
        assert card.locator("h3").inner_text()=="The Art of the Comeback"
        assert card.locator(".swPrimary").get_attribute("href")=="https://thefullscope.substack.com/p/the-art-of-the-comeback"
        page.get_by_role("button",name="Fan Challenges",exact=True).click()
        assert card.locator("h3").inner_text()=="Can you beat Nick?"
        assert "fantasy=1&beat=1" in card.locator(".swPrimary").get_attribute("href")
        assert "fantasy=1&beat=1" in card.locator(".swSecondary").get_attribute("href")
        assert "No host picks or scores are claimed" in card.inner_text()
        page.get_by_role("button",name="Next →",exact=True).click()
        assert card.locator(".swPrimary").get_attribute("href")=="./daily-challenges.html"
        assert page.evaluate("document.documentElement.scrollWidth <= innerWidth")
        assert page.locator(".swSpotlight button").evaluate_all("(bs)=>bs.every(b=>b.getBoundingClientRect().height>=44)")
        assert not errors,errors
        page.get_by_role("button",name="All",exact=True).click()
        page.screenshot(path=f"/tmp/scope-weekly-{width}.png",full_page=True)
        # Compact embed: exact same public module in detached fixture, preserve host content.
        page.evaluate("""()=>{ document.body.replaceChildren();const before=document.createElement('section');before.id='scoreboard';before.textContent='Scoreboard';const mount=document.createElement('section');mount.dataset.scopeWeeklySpotlight='';mount.dataset.compact='true';const after=document.createElement('section');after.id='reel';after.textContent='Welcome reel';document.body.append(before,mount,after);ScopeWeeklySpotlight.mount(mount) }""")
        assert page.locator("#scoreboard").inner_text()=="Scoreboard"
        assert page.locator("#reel").inner_text()=="Welcome reel"
        assert page.locator(".swAll").get_attribute("href")=="./scope-weekly-spotlight.html"
        assert page.evaluate("document.documentElement.scrollWidth <= innerWidth")
        page.close()
        print(f"PASS {width}x{height}: filters, sequential navigation, real images/credits, correct CTAs, touch target size and compact mount")
    # Regular autoplay and explicit pause (without reduced motion).
    page=browser.new_page(viewport={"width":1200,"height":800},reduced_motion="no-preference")
    page.goto(base+"scope-weekly-spotlight.html")
    page.mouse.move(0,0)
    assert page.get_by_role("button",name="Pause rotation").is_visible()
    page.wait_for_function("document.querySelector('.swCard h3').textContent === 'Find your next move'",timeout=15000)
    page.get_by_role("button",name="Pause rotation").click()
    assert page.get_by_role("button",name="Play rotation").is_visible()
    page.close()
    print("PASS default rotation, manual pause and reduced-motion behavior")
    browser.close()
