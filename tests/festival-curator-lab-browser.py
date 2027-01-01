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
        pg=ctx.new_page();errors=[];external=[]
        pg.on("dialog",lambda d:d.accept());pg.on("pageerror",lambda e:errors.append(str(e)))
        pg.route("**/*",lambda r:r.continue_() if r.request.url.startswith(base) else (external.append(r.request.url),r.abort()))
        def open_tool(tool):
            pg.goto(base+"festival-curator-lab.html?tool="+tool)
            assert pg.locator(".fvlTabs a[aria-current=page]").count()==1
            assert pg.evaluate("document.documentElement.scrollWidth<=innerWidth")
            assert pg.locator(".fvlPage button:visible").evaluate_all("(bs)=>bs.every(n=>n.getBoundingClientRect().height>=44)")
        def field(k,v,prefix="entry-"):pg.locator(f'[name="{prefix+k}"]').fill(str(v))
        def select(k,v,prefix="entry-"):pg.locator(f'[name="{prefix+k}"]').select_option(v)
        def out():return pg.locator("#fvlOutput").input_value()
        def add(label):pg.get_by_role("button",name=label,exact=True).click()
        def save():add("Save on this device")
        def export():
            with pg.expect_download() as d:add("Download result .txt")
            return Path(d.value.path()).read_text()
        open_tool("program");field("start","22:00","setting-");field("window",150,"setting-");field("break",15,"setting-")
        field("title","Lantern Bridge");field("minutes",80);add("Add film");field("title","Harbor Signal");field("minutes",70);add("Add film")
        assert "Total: 165 min" in out() and "Day +1 00:45" in out() and "15 minutes over" in out()
        pg.get_by_role("button",name="Move Harbor Signal earlier").click();assert out().index("Harbor Signal")<out().index("Lantern Bridge")
        field("window",180,"setting-");assert "15 minutes remain" in export();save();pg.reload();assert "Harbor Signal" in out()
        open_tool("pairing");field("max",180,"setting-");select("theme","Friendship","setting-")
        for title,runtime,theme,tone in [("Lantern Bridge",80,"Friendship","Reflective"),("Harbor Signal",70,"Friendship","Energizing"),("Night Harbor",150,"Change","Reflective")]:
            field("title",title);field("minutes",runtime);select("theme",theme);select("tone",tone);add("Add film")
        assert "Lantern Bridge + Harbor Signal — 160 min — 3/3" in out() and "2 exceed the window" in out()
        field("title","lantern bridge");add("Add film");assert "distinct film titles" in pg.locator(".fvlStatus").inner_text();add("Clear entry form");save();assert "3 possible pairs" in export()
        open_tool("review");field("capacity",35,"setting-");field("title","Fictional short A");field("minutes",20);field("story",5);field("craft",4);field("original",3);add("Add fictional submission")
        field("title","Fictional short B");field("minutes",25);add("Add fictional submission")
        assert "4.15 / 5" in out();pg.get_by_role("button",name="Select for shortlist").first.click();pg.get_by_role("button",name="Select for shortlist").click();assert "45/35 minutes" in out()
        pg.get_by_role("button",name="Remove from shortlist").last.click();assert "20/35 minutes" in out();field("storyWeight",0,"setting-");field("craftWeight",0,"setting-");field("originalWeight",0,"setting-");assert "No score because all weights are zero" in export();save()
        open_tool("audience");assert "No entries" in out()
        for rating,clarity,rec in [(5,4,"Yes"),(2,3,"No"),(4,5,"Maybe")]:
            field("rating",rating);field("clarity",clarity);select("recommend",rec);add("Add anonymous response")
        assert "Entered responses: 3" in out() and "Overall mean: 3.67" in out() and "Program clarity mean: 4.00" in out()
        assert "5/5: 1" in export() and "no public audience or attendance is inferred" in out().lower();save()
        open_tool("conflicts")
        for title,room,start,runtime,cap,att,group in [("A","Room A","18:00",90,30,40,"Group 1"),("B","room a","19:00",60,30,20,"Group 2"),("C","Room B","19:00",60,50,20,"Group 1")]:
            field("title",title);field("room",room);field("start",start);field("minutes",runtime);field("capacity",cap);field("attendance",att);field("group",group);add("Add screening")
        assert "Room overlap: A and B" in out() and "Shared group clash: A and C" in out() and "10 over" in out()
        pg.get_by_role("button",name="Edit",exact=True).first.click();field("start","17:00");field("attendance",25);add("Update entry");assert "No conflicts detected" in export();save()
        pg.emulate_media(media="print");assert pg.locator(".fvlPrint").is_visible() and not pg.locator(".fvlPanel").first.is_visible();pg.emulate_media(media="screen")
        add("Reset this tool");assert "No sessions entered" in out()
        open_tool("program");assert "Harbor Signal" in out()
        assert not errors,errors
        assert not external,external
        pg.screenshot(path=f"/tmp/festival-curator-{width}.png",full_page=True)
        ctx.close()
        print(f"PASS {width}x{height}: all five distinct routes, midnight math, fitting/excluded pair ranking, manual normalized rubric and shortlist capacity, actual anonymous summary, room/group/capacity conflicts, exports/print and private saves")
    b.close()
server.shutdown()
