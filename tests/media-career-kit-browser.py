from pathlib import Path
from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler
from threading import Thread
from functools import partial
from playwright.sync_api import sync_playwright
from datetime import date,timedelta
import os
ROOT=Path(__file__).resolve().parents[1]
class Handler(SimpleHTTPRequestHandler):
    def log_message(self,*_):pass
server=ThreadingHTTPServer(("127.0.0.1",0),partial(Handler,directory=str(ROOT)))
Thread(target=server.serve_forever,daemon=True).start()
base=f"http://127.0.0.1:{server.server_port}/"
with sync_playwright() as p:
    b=p.chromium.launch(executable_path=os.getenv("CHROMIUM_BIN") or None,args=["--no-sandbox"])
    for width,height in [(1440,900),(390,844),(320,700)]:
        ctx=b.new_context(viewport={"width":width,"height":height},is_mobile=width<700,has_touch=width<700,accept_downloads=True,permissions=["clipboard-read","clipboard-write"])
        pg=ctx.new_page();errors=[];external=[]
        pg.on("dialog",lambda d:d.accept())
        pg.on("pageerror",lambda e:errors.append(str(e)))
        pg.route("**/*",lambda r:r.continue_() if r.request.url.startswith(base) else (external.append(r.request.url),r.abort()))
        def open_tool(tool):
            pg.goto(base+"media-career-kit.html?tool="+tool)
            assert pg.locator(".mckTabs a[aria-current=page]").count()==1
            assert pg.evaluate("document.documentElement.scrollWidth<=innerWidth")
            assert pg.locator(".mckPage button:visible").evaluate_all("(bs)=>bs.every(n=>n.getBoundingClientRect().height>=44)")
        def field(k,v):pg.locator(f'[name="{k}"]').fill(v)
        def select(k,v):pg.locator(f'[name="{k}"]').select_option(v)
        def out():return pg.locator("#mckOutput").input_value()
        def export():
            with pg.expect_download() as d:pg.get_by_role("button",name="Download .txt").click()
            return Path(d.value.path()).read_text()
        def save():pg.get_by_role("button",name="Save on this device").click()
        open_tool("portfolio");field("title","Harbor game analysis");field("url","javascript:alert(1)");pg.get_by_role("button",name="Add to portfolio").click();assert "valid http or https" in pg.locator(".mckStatus").inner_text()
        field("url","https://example.com/sample");field("role","Original analysis and diagrams");field("skill","Research; writing");pg.get_by_role("button",name="Add to portfolio").click()
        assert "Harbor game analysis" in out() and "https://example.com/sample" in out()
        field("title","Cinema craft interview");select("format","Podcast");pg.get_by_role("button",name="Add to portfolio").click()
        select("filter","Podcast");assert "Cinema craft interview" in out() and "Harbor game analysis" not in out()
        pg.get_by_role("button",name="Edit entry").click();field("title","Cinema interview draft");pg.get_by_role("button",name="Update entry").click();assert "Cinema interview draft" in export();save()
        pg.reload();assert "Cinema interview draft" in out()
        open_tool("interview");select("prompt","2");select("duration","30");assert "video producer" in out().lower();pg.get_by_role("button",name="Start practice").click();pg.wait_for_function("document.querySelector('.mckClock').textContent !== '0:30'",timeout=4000)
        pg.get_by_role("button",name="Pause timer").click();assert pg.get_by_role("button",name="Start practice").is_visible();pg.get_by_role("button",name="Finish response").click()
        field("notes","Confirm sources; describe clip plan; add captions.");pg.get_by_label("Answered the specific question").check();pg.get_by_label("Named evidence or honest limits").check();assert "2 / 4" in pg.locator(".mckTag").inner_text()
        assert "Recorded practice timer:" in out() and "[x] Named evidence" in export();save()
        open_tool("pitch");field("subject","Original article on team communication");field("angle","Explain communication through a fictional tabletop example.");field("audience","New sports readers");field("sources","Verify public team statements");select("format","Article");field("deliverable","600 words");assert "EDITORIAL PITCH — PRIVATE DRAFT" in out() and "No communication has been sent" in export();save()
        open_tool("calendar");today=date.today();past=(today-timedelta(days=2)).isoformat();future=(today+timedelta(days=3)).isoformat()
        field("title","Later video");field("due",future);select("format","Video");pg.get_by_role("button",name="Add to calendar").click()
        field("title","Earlier article");field("due",past);select("status","Draft");pg.get_by_role("button",name="Add to calendar").click()
        assert out().index("Earlier article")<out().index("Later video")
        select("filter","overdue");assert "Earlier article" in out() and "Later video" not in out()
        pg.get_by_role("button",name="Edit entry").click();select("status","Published");pg.get_by_role("button",name="Update entry").click();assert "Earlier article" not in out()
        select("filter","published");assert "Earlier article" in export();save()
        open_tool("media-kit");field("name","Fictional creator");field("skills","Original writing and analysis");field("metric","Newsletter subscribers");field("value","123")
        assert "123" not in out() and "not included" in out();field("source","Own test dashboard");field("asof",future);assert "123" not in out()
        field("asof",past);assert "123" in out() and "not independently verified" in out()
        field("sample","javascript:alert(1)");assert "javascript:" not in export();field("sample","https://example.com/public-work")
        assert "https://example.com/public-work" in export();save()
        pg.get_by_role("button",name="Copy document").click();assert "CREATOR MEDIA KIT" in pg.evaluate("navigator.clipboard.readText()")
        pg.emulate_media(media="print");assert pg.locator(".mckPrint").is_visible() and not pg.locator(".mckPanel").first.is_visible();pg.emulate_media(media="screen")
        pg.get_by_role("button",name="Reset this tool").click();assert pg.locator('[name="name"]').input_value()==""
        open_tool("portfolio");assert "Cinema interview draft" in out()
        assert not external,external
        assert not errors,errors
        pg.screenshot(path=f"/tmp/media-career-{width}.png",full_page=True)
        ctx.close()
        print(f"PASS {width}x{height}: five routes, CRUD/filter and schedule order, actual timed practice, draft-only pitch, truthful metric gate, downloads, clipboard, print, local reset isolation, no external requests")
    b.close()
server.shutdown()
