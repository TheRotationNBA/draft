from pathlib import Path
from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler
from threading import Thread
from functools import partial
from playwright.sync_api import sync_playwright
import os,json,xml.etree.ElementTree as ET
ROOT=Path(__file__).resolve().parents[1]
class Handler(SimpleHTTPRequestHandler):
    def log_message(self,*_):pass
server=ThreadingHTTPServer(("127.0.0.1",0),partial(Handler,directory=str(ROOT)));Thread(target=server.serve_forever,daemon=True).start()
base=f"http://127.0.0.1:{server.server_port}/"
with sync_playwright() as p:
    b=p.chromium.launch(executable_path=os.getenv("CHROMIUM_BIN") or None,args=["--no-sandbox"])
    for width,height in [(1440,900),(390,844),(320,700)]:
        ctx=b.new_context(viewport={"width":width,"height":height},reduced_motion="reduce",is_mobile=width<700,has_touch=width<700,accept_downloads=True)
        pg=ctx.new_page();errors=[];external=[];pg.on("dialog",lambda d:d.accept());pg.on("pageerror",lambda e:errors.append(str(e)))
        pg.route("**/*",lambda r:r.continue_() if r.request.url.startswith(base) else (external.append(r.request.url),r.abort()))
        def open_tool(tool):
            pg.goto(base+"cinema-interactive-workshop.html?tool="+tool)
            assert pg.locator(".ciwTabs a[aria-current=page]").count()==1
            assert pg.evaluate("document.documentElement.scrollWidth<=innerWidth")
            assert pg.locator(".ciwPage button:visible").evaluate_all("(bs)=>bs.every(n=>n.getBoundingClientRect().height>=44)")
        def field(k,v):pg.locator(f'[name="{k}"]').fill(str(v))
        def select(k,v):pg.locator(f'[name="{k}"]').select_option(v)
        def slide(k,v):pg.locator(f'[name="{k}"]').evaluate("(n,v)=>{n.value=v;n.dispatchEvent(new Event('input',{bubbles:true}))}",str(v))
        def btn(t):return pg.get_by_role("button",name=t,exact=True)
        def export(t="Download text result"):
            with pg.expect_download() as d:btn(t).click()
            return Path(d.value.path()).read_text()
        def out():return pg.locator("#ciwOutput").input_value()
        def save():btn("Save on this device").click()
        open_tool("branch");field("N1-title","Original harbor junction");assert "2 reachable endings" in pg.locator(".ciwMetric").inner_text()
        btn("Play from start").click();btn("Wait for sunrise").click();assert pg.get_by_text("Ending reached: Sunrise ending").is_visible()
        btn("Restart story").click();btn("Follow the lantern").click();btn("Share the light").click();assert pg.get_by_text("Ending reached: Shared light ending").is_visible()
        graph=json.loads(export("Download graph JSON"));assert graph["lastPlayedPath"]==["N1","N2","N4"]
        select("N1-toA","");assert btn("Download graph JSON").is_disabled();select("N1-toA","N2");save()
        open_tool("branch");assert pg.locator(".ciwTabs a").count()==1;assert pg.locator('[name="N1-title"]').input_value()=="Original harbor junction"
        open_tool("screenplay");assert pg.locator(".ciwTabs a").count()==1;assert pg.locator(".ciwTabs a[aria-current=page]").inner_text().strip()=="Branching Movie Story Builder"
        assert not errors,errors;assert not external,external
        ctx.close();print("PASS branching movie story",width)
    b.close()
server.shutdown()
