from pathlib import Path
from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler
from threading import Thread
from functools import partial
from playwright.sync_api import sync_playwright
import os
ROOT=Path(__file__).resolve().parents[1]
class Handler(SimpleHTTPRequestHandler):
    def log_message(self,*_): pass
server=ThreadingHTTPServer(("127.0.0.1",0),partial(Handler,directory=str(ROOT)))
Thread(target=server.serve_forever,daemon=True).start()
base=f"http://127.0.0.1:{server.server_port}/"
with sync_playwright() as p:
    b=p.chromium.launch(executable_path=os.getenv("CHROMIUM_BIN") or None,args=["--no-sandbox"])
    for width,height in [(1440,900),(390,844),(320,700)]:
        context=b.new_context(viewport={"width":width,"height":height},is_mobile=width<700,has_touch=width<700,accept_downloads=True)
        page=context.new_page()
        external=[];errors=[]
        page.on("pageerror",lambda error:errors.append(str(error)))
        page.route("**/*",lambda route:route.continue_() if route.request.url.startswith(base) else (external.append(route.request.url),route.abort()))
        page.on("dialog",lambda d:d.accept())
        def open_tool(tool):
            page.goto(base+"story-workshop.html?tool="+tool)
            assert page.locator(".stwTabs a[aria-current=page]").count()==1
            assert page.evaluate("document.documentElement.scrollWidth<=innerWidth")
            assert page.locator(".stwPage button:visible").evaluate_all("(b)=>b.every(n=>n.getBoundingClientRect().height>=44)")
        def field(name,value):page.locator(f'[name="{name}"]').fill(value)
        def output():return page.locator("#stwOutput").input_value()
        def save():page.get_by_role("button",name="Save on this device").click()
        def download():
            with page.expect_download() as d:page.get_by_role("button",name="Download .txt").click()
            result=d.value
            return Path(result.path()).read_text()
        open_tool("pitch")
        field("title","Lantern Bridge");field("hero","a young bridge keeper");field("goal","restore the lantern");field("obstacle","a storm");field("stakes","the harbor signal");field("hook","a moving bridge")
        assert "a young bridge keeper must restore the lantern" in output() and "a storm" in output()
        assert "PITCH SHEET" in download()
        save();page.reload();assert page.locator('[name="title"]').input_value()=="Lantern Bridge"
        open_tool("trailer");field("title","Lantern Bridge trailer");field("row-0-duration","8");field("row-0-visual","Wide shot of an empty pier");field("row-1-duration","12");field("row-1-visual","Close shot of an unlit lantern")
        assert "00:00–00:08" in output() and "00:08–00:20" in output()
        page.locator(".stwTile").nth(1).get_by_role("button",name="↑ Move earlier").click()
        assert "SHOT 1 | 00:00–00:12" in output() and output().index("Close shot")<output().index("Wide shot")
        page.get_by_role("button",name="+ Add shot").click()
        assert page.locator(".stwTile").count()==4
        page.locator(".stwTile").nth(3).get_by_role("button",name="Remove").click()
        assert page.locator(".stwTile").count()==3
        save();assert "TIMED TRAILER STORYBOARD" in download()
        open_tool("character");field("name","Mara Vale");field("belief","Only solitude keeps me safe");field("trigger","A rescue signal appears");field("choice","Share the lantern");field("end","Trust can be earned")
        assert "ACT I" in output() and "ACT III" in output() and "Share the lantern" in output()
        assert "CHARACTER ARC" in download();save()
        open_tool("scene");field("title","Lantern Bridge");field("row-0-action","Open the harbor gate");field("row-1-conflict","A rope breaks");page.get_by_role("button",name="+ Add story beat").click();field("row-3-label","Coda")
        assert "BEAT 4: Coda" in output() and "A rope breaks" in output()
        save();assert "SCENE / EPISODE PLAN" in download()
        open_tool("review");field("title","My fictional short");field("verdict","A calm and thoughtful short");field("story","5");field("spoilers","SECRET REVEAL EXCLUDED")
        assert "Average: 3.4/5" in output() and "SECRET REVEAL EXCLUDED" not in output()
        assert "SECRET REVEAL EXCLUDED" not in download()
        save();page.reload();assert page.locator('[name="spoilers"]').input_value()=="SECRET REVEAL EXCLUDED"
        page.get_by_role("button",name="Clear this draft").click()
        assert page.locator('[name="title"]').input_value()==""
        open_tool("pitch");assert page.locator('[name="title"]').input_value()=="Lantern Bridge"
        assert not errors,errors
        assert not external,external
        page.screenshot(path=f"/tmp/story-workshop-{width}.png",full_page=True)
        context.close()
        print(f"PASS {width}x{height}: five tools, distinct exported documents, timed reorder, rubric and private spoiler exclusion, per-tool save/reset, responsive bounds, no external calls")
    b.close()
server.shutdown()
