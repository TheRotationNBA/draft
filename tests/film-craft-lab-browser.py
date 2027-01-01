from pathlib import Path
from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler
from threading import Thread
from functools import partial
from playwright.sync_api import sync_playwright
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
        ctx=b.new_context(viewport={"width":width,"height":height},is_mobile=width<700,has_touch=width<700,accept_downloads=True)
        page=ctx.new_page();outbound=[];errors=[]
        page.on("dialog",lambda d:d.accept());page.on("pageerror",lambda e:errors.append(str(e)))
        page.route("**/*",lambda r:r.continue_() if r.request.url.startswith(base) else (outbound.append(r.request.url),r.abort()))
        def open_tool(tool):
            page.goto(base+"film-craft-lab.html?tool="+tool)
            assert page.locator(".fclTabs a[aria-current=page]").count()==1
            assert page.evaluate("document.documentElement.scrollWidth<=innerWidth")
            assert page.locator(".fclPage button:visible").evaluate_all("(bs)=>bs.every(n=>n.getBoundingClientRect().height>=44)")
        def choose(name,value):page.locator(f'[name="{name}"]').select_option(value)
        def slide(name,value):page.locator(f'[name="{name}"]').evaluate("(e,v)=>{e.value=v;e.dispatchEvent(new Event('input',{bubbles:true}))}",str(value))
        def download(name):
            with page.expect_download() as d:page.get_by_role("button",name=name).click()
            return Path(d.value.path()).read_text()
        def save():page.get_by_role("button",name="Save on this device").click()
        def msg():return page.locator(".fclResult").inner_text()
        open_tool("frame");choose("ratio","9:16");slide("x",10);assert "outside" in msg();slide("x",50);slide("y",45);assert "fits" in msg();assert "9:16" in download("Download result .txt")
        assert '<svg' in download("Download original SVG");save();page.reload();assert page.locator('[name="ratio"]').input_value()=="9:16"
        open_tool("light");slide("key",5);assert "Gentle modeled contrast" in msg();slide("key",100);slide("fill",5);assert "Strong modeled contrast" in msg();choose("mood","cool");assert "hsl(190" in download("Download original SVG")
        save();assert "Mood: cool" in download("Download result .txt")
        open_tool("continuity");page.get_by_role("button",name="Lamp",exact=True).click();page.get_by_role("button",name="Book",exact=True).click();page.get_by_role("button",name="Chair",exact=True).click();page.get_by_role("button",name="Check selected differences").click()
        assert "Found 2 of 3" in msg() and "False alarms: chair" in msg() and "Missed: plant" in msg()
        page.get_by_role("button",name="Retry this case").click()
        for name in ["Lamp","Book","Plant"]:page.get_by_role("button",name=name,exact=True).click()
        page.get_by_role("button",name="Check selected differences").click();assert "Found 3 of 3" in msg();assert "Evidence:" in download("Download result .txt")
        page.get_by_role("button",name="Next case").click();assert "Case 2" in page.locator(".fclPanel h3").first.inner_text();save()
        open_tool("edit");assert "4 / 4" in msg();choose("goal","tension");assert "4 / 4" in msg();page.get_by_role("button",name="Move Lantern goes dark later").click();assert "3 / 4" in msg();page.get_by_role("button",name="Move Storm at the gate earlier").click();page.get_by_role("button",name="Move Storm at the gate earlier").click();assert "4 / 4" in msg()
        assert "2. Storm at the gate" in download("Download result .txt");save()
        open_tool("production");choose("camera","coverage");choose("sound","double");choose("continuity","review");assert "12 minutes over" in msg();choose("scene","detail");choose("camera","balanced");choose("sound","direct");assert "3 minutes remain" in msg() and "All selected practice targets met" in msg();assert "fictional" in download("Download result .txt");save()
        page.get_by_role("button",name="Reset this tool").click();assert page.locator('[name="scene"]').input_value()=="dialogue"
        open_tool("light");assert page.locator('[name="mood"]').input_value()=="cool"
        page.screenshot(path=f"/tmp/film-craft-{width}.png",full_page=True)
        assert not outbound,outbound
        assert not errors,errors
        ctx.close()
        print(f"PASS {width}x{height}: five distinct routes; actual crops, lighting export, continuity correct/incorrect feedback, edit objective/reorder, production tradeoffs, device saves, no external requests")
    b.close()
server.shutdown()
