from pathlib import Path
from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler
from threading import Thread
from functools import partial
from playwright.sync_api import sync_playwright
import os,xml.etree.ElementTree as ET
ROOT=Path(__file__).resolve().parents[1]
class Handler(SimpleHTTPRequestHandler):
    def log_message(self,*_):pass
server=ThreadingHTTPServer(("127.0.0.1",0),partial(Handler,directory=str(ROOT)))
Thread(target=server.serve_forever,daemon=True).start()
base=f"http://127.0.0.1:{server.server_port}/"
with sync_playwright() as p:
    b=p.chromium.launch(executable_path=os.getenv("CHROMIUM_BIN") or None,args=["--no-sandbox"])
    for width,height in [(1440,900),(390,844),(320,700)]:
        ctx=b.new_context(viewport={"width":width,"height":height},reduced_motion="reduce",is_mobile=width<700,has_touch=width<700,accept_downloads=True)
        pg=ctx.new_page();errors=[];external=[];pg.on("dialog",lambda d:d.accept());pg.on("pageerror",lambda e:errors.append(str(e)))
        pg.route("**/*",lambda r:r.continue_() if r.request.url.startswith(base) else (external.append(r.request.url),r.abort()))
        def open_tool(tool):
            pg.goto(base+"fan-illustration-studio.html?tool="+tool)
            assert pg.locator(".fisTabs a[aria-current=page]").count()==1
            assert pg.evaluate("document.documentElement.scrollWidth<=innerWidth")
            assert pg.locator(".fisPage button:visible").evaluate_all("(bs)=>bs.every(n=>n.getBoundingClientRect().height>=44)")
        def field(k,v):pg.locator(f'[name="{k}"]').fill(str(v))
        def select(k,v):pg.locator(f'[name="{k}"]').select_option(v)
        def slide(k,v):pg.locator(f'[name="{k}"]').evaluate("(n,v)=>{n.value=v;n.dispatchEvent(new Event('input',{bubbles:true}))}",str(v))
        def btn(t):return pg.get_by_role("button",name=t,exact=True)
        def export(t):
            with pg.expect_download() as d:btn(t).click()
            raw=Path(d.value.path()).read_text();node=ET.fromstring(raw);assert "svg" in node.tag;assert "script" not in raw.lower();return raw,node
        def preview():return pg.locator(".fisArtwork svg").text_content()
        def save():btn("Save on this device").click()
        open_tool("card");field("alias","Orbit Spark");select("avatar","Comet");field("number",42);slide("agility",93);select("palette","ocean")
        assert "Orbit Spark" in preview() and "#42" in preview() and "93" in preview()
        raw,_=export("Download original SVG");assert "FICTIONAL" in raw and "Orbit Spark" in raw;save();pg.reload();assert pg.locator('[name="alias"]').input_value()=="Orbit Spark"
        open_tool("comic");field("title","Quiet Orbit");field("row-0-dialogue","First practice pass");field("row-1-dialogue","We found our rhythm");select("row-0-action","Celebrate");btn("+ Add panel").click();field("row-2-dialogue","Next original panel")
        pg.locator(".fisCard").nth(2).get_by_role("button",name="↑ Earlier").click();assert preview().index("Next original panel")<preview().index("We found our rhythm")
        raw,node=export("Download original SVG");assert node.attrib["viewBox"]=="0 0 800 864" and "Quiet Orbit" in raw;save()
        open_tool("stickers");field("title","Orbit badges");field("row-0-label","Create");select("row-0-shape","Diamond");btn("+ Add sticker").click();field("row-2-label","Keep going");select("row-2-shape","Ball");assert "Keep going" in preview()
        pg.locator(".fisCard").nth(1).get_by_role("button",name="Remove",exact=True).click();raw,node=export("Download original SVG");assert "Create" in raw and "Keep going" in raw and "stroke-dasharray" in raw and node.attrib["viewBox"]=="0 0 500 310";save()
        open_tool("animation");assert pg.locator(".fisTime").inner_text()=="0.00 s";slide("row-1-x",65);field("row-0-seconds",2);slide("row-1-angle",135);assert "3 seconds" in pg.locator(".fisMetric").inner_text()
        btn("Play animation").click();pg.wait_for_function("parseFloat(document.querySelector('.fisTime').textContent)>.25");btn("Pause animation").click();offset=pg.locator(".fisTime").inner_text();pg.wait_for_timeout(220);assert pg.locator(".fisTime").inner_text()==offset
        pg.get_by_label("Animation timeline scrubber").evaluate("n=>{n.value=2;n.dispatchEvent(new Event('input',{bubbles:true}))}");assert pg.locator(".fisTime").inner_text()=="2.00 s";assert pg.locator(".fisArtwork svg g").first.get_attribute("transform")=="translate(416 90)"
        pg.get_by_label("Loop during preview and animated SVG export").uncheck()
        raw,node=export("Download animated SVG");anim=node.findall(".//{http://www.w3.org/2000/svg}animateTransform");assert len(anim)==2 and all(a.attrib["repeatCount"]=="1" and a.attrib["dur"]=="3s" for a in anim) and "416 90" in next(a for a in anim if a.attrib["type"]=="translate").attrib["values"]
        # Verify the saved declarative SVG itself animates in a real browser.
        native_motion=pg.evaluate("""async (source)=>{const doc=new DOMParser().parseFromString(source,'image/svg+xml');const s=document.importNode(doc.documentElement,true);s.style.cssText='position:fixed;width:160px;height:90px;left:0;top:0';document.body.append(s);s.pauseAnimations();s.setCurrentTime(0);const g=s.querySelector('g');const initial=g.transform.animVal.getItem(0).matrix.e;s.setCurrentTime(1);const next=g.transform.animVal.getItem(0).matrix.e;s.remove();return [initial,next]}""",raw)
        assert native_motion[1]>native_motion[0]+20,native_motion
        raw,node=export("Download still-frame strip");assert "FRAME 3" in raw and not node.findall(".//{http://www.w3.org/2000/svg}animateTransform")
        save();btn("Reset this tool").click();assert "2 seconds" in pg.locator(".fisMetric").inner_text()
        open_tool("card");assert pg.locator('[name="alias"]').input_value()=="Orbit Spark"
        assert not external,external;assert not errors,errors
        pg.screenshot(path=f"/tmp/fan-illustration-{width}.png",full_page=True)
        ctx.close();print(f"PASS {width}x{height}: distinct real collectible, comic reorder, sticker sheet, live motion/scrub, XML animated+still exports and private persistence, no external calls")
    b.close()
server.shutdown()
