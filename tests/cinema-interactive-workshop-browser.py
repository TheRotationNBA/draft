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
        open_tool("screenplay");field("title","Original Harbor Scene");select("entry-kind","Dialogue");field("entry-text","We can restore the light.");btn("Add screenplay block").click();assert "We can restore the light." in out()
        pg.evaluate("document.body.dataset.print='screenplay'");pg.emulate_media(media="print");assert pg.locator(".ciwScreenplayPrint").is_visible() and not pg.locator(".ciwPanel").first.is_visible()
        pdf=pg.pdf(print_background=False,prefer_css_page_size=True);assert pdf.startswith(b"%PDF");pg.emulate_media(media="screen");assert "INT. INVENTED STUDIO" in export();save()
        open_tool("grade");slide("saturation",0);slide("warmth",32);slide("contrast",130);xml=ET.fromstring(export("Download original SVG"));assert xml.find(".//{http://www.w3.org/2000/svg}feColorMatrix").attrib["values"]=="0" and xml.find(".//{http://www.w3.org/2000/svg}feFuncR") is not None;save()
        open_tool("focus");slide("distance",15);slide("depth",5);slide("blur",100);assert "Foreground 0.0" in out() and "Background 13.0" in out();xml=ET.fromstring(export("Download original SVG"));assert len(xml.findall(".//{http://www.w3.org/2000/svg}feGaussianBlur"))==3;save()
        open_tool("blocking");assert "1 strict interior geometric crossing" in out()
        select("entry-actor","A");slide("entry-x",95);slide("entry-y",25);btn("Add waypoint").click();assert "A · x 95%" in out();xml=ET.fromstring(export("Download original SVG"));assert len(xml.findall(".//{http://www.w3.org/2000/svg}polyline"))==2;save()
        open_tool("foley")
        for label,st,dur,layer in [("Original footsteps",0,5,"Foley"),("Quiet room note",3,6,"Room tone note")]:
            field("entry-label",label);field("entry-start",st);field("entry-duration",dur);select("entry-layer",layer);btn("Add cue").click()
        assert "Last cue ends 9s" in export() and "1 overlapping" in out();save()
        open_tool("location");field("entry-label","Fictional room A");field("entry-access",5);btn("Add location").click();field("entry-label","Fictional room B");field("entry-quiet",5);btn("Add location").click();field("access",100)
        assert out().index("Fictional room A")<out().index("Fictional room B") and "4.14/5" in export();save()
        open_tool("coverage");field("entry-label","Wide plan");field("entry-seconds",20);field("entry-takes",3);field("entry-setup",2);btn("Add shot").click();field("entry-label","Pan plan");select("entry-movement","Pan");field("entry-seconds",10);field("entry-takes",2);field("entry-setup",1);btn("Add shot").click()
        assert "Total estimated effort: 260 seconds" in out() and "Pan: 20s" in export();save()
        open_tool("credits");field("title","Fictional Orbit");field("duration",8);field("entry-role","Original design");field("entry-credit","Fictional entity C");btn("Add credit").click();btn("Play roll").click();pg.wait_for_function("parseFloat(document.querySelector('.ciwTime').textContent)>3.2");btn("Pause roll").click();raw=export("Download animated SVG");xml=ET.fromstring(raw);assert xml.find(".//{http://www.w3.org/2000/svg}animateTransform").attrib["dur"]=="8s" and "Fictional entity C" in raw;save()
        native=pg.evaluate("""(raw)=>{const s=document.importNode(new DOMParser().parseFromString(raw,'image/svg+xml').documentElement,true);document.body.append(s);s.pauseAnimations();s.setCurrentTime(0);const g=s.querySelector('g');const a=g.transform.animVal.getItem(0).matrix.f;s.setCurrentTime(2);const b=g.transform.animVal.getItem(0).matrix.f;s.remove();return [a,b]}""",raw)
        assert native[1]<native[0]-10
        open_tool("windows")
        for label,ch,st,en,exc in [("Window A","Festival","2027-01-10","2027-01-20",True),("Window B","Streaming","2027-01-15","2027-01-25",False)]:
            field("entry-label",label);select("entry-channel",ch);field("entry-start",st);field("entry-end",en)
            if exc:pg.locator('[name="entry-exclusive"]').check()
            btn("Add window").click()
        assert "Assumed exclusive restriction" in out();pg.get_by_role("button",name="Edit",exact=True).last.click();field("entry-start","2027-01-21");btn("Update entry").click();assert "No flagged overlaps" in export();save()
        btn("Reset this tool").click();assert "0 windows" in out();open_tool("grade");assert pg.locator('[name="saturation"]').input_value()=="0"
        assert not errors,errors;assert not external,external
        pg.screenshot(path=f"/tmp/cinema-interactive-{width}.png",full_page=True)
        ctx.close();print(f"PASS {width}x{height}: ten distinct routes, playable branch endings, print PDF, vector grading/blur, blocking intersections, Foley time overlaps, weights, coverage math, native credit roll and release-window checks, local save/export")
    b.close()
server.shutdown()
