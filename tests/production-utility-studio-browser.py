from pathlib import Path
from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler
from threading import Thread
from functools import partial
from playwright.sync_api import sync_playwright
import os, xml.etree.ElementTree as ET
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
        pg=ctx.new_page();errors=[];external=[]
        pg.on("dialog",lambda d:d.accept());pg.on("pageerror",lambda e:errors.append(str(e)))
        pg.route("**/*",lambda r:r.continue_() if r.request.url.startswith(base) else (external.append(r.request.url),r.abort()))
        def open_tool(tool):
            pg.goto(base+"production-utility-studio.html?tool="+tool)
            assert pg.locator(".pusTabs a[aria-current=page]").count()==1
            assert pg.evaluate("document.documentElement.scrollWidth<=innerWidth")
            assert pg.locator(".pusPage button:visible").evaluate_all("(bs)=>bs.every(n=>n.getBoundingClientRect().height>=44)")
        def field(k,v):pg.locator(f'[name="{k}"]').fill(str(v))
        def select(k,v):pg.locator(f'[name="{k}"]').select_option(v)
        def slide(k,v):pg.locator(f'[name="{k}"]').evaluate("(n,v)=>{n.value=v;n.dispatchEvent(new Event('input',{bubbles:true}))}",str(v))
        def btn(t):return pg.get_by_role("button",name=t,exact=True)
        def download(t):
            with pg.expect_download() as d:btn(t).click()
            return Path(d.value.path()).read_text()
        def save():btn("Save on this device").click()
        def out():return pg.locator("#pusOutput").input_value()
        open_tool("prompter")
        script="Original practice script.\n"*65;field("script",script);slide("speed",100);slide("size",40)
        assert pg.locator(".pusPrompter").evaluate("(n)=>n.scrollTop")==0
        btn("Start scrolling").click();pg.wait_for_function("document.querySelector('.pusPrompter').scrollTop > 10")
        pg.locator(".pusPrompter").focus();pg.keyboard.press("Escape");offset=pg.locator(".pusPrompter").evaluate("(n)=>n.scrollTop");pg.wait_for_timeout(250);assert pg.locator(".pusPrompter").evaluate("(n)=>n.scrollTop")==offset
        btn("Return to top").click();assert pg.locator(".pusPrompter").evaluate("(n)=>n.scrollTop")==0
        pg.locator(".pusPrompter").focus();pg.keyboard.press("Space");pg.wait_for_function("document.querySelector('.pusPrompter').scrollTop>10");pg.keyboard.press("Escape")
        assert download("Download .txt")==script;save();pg.reload();assert pg.locator('[name="script"]').input_value()==script
        open_tool("readtime");field("script","one two three four five\n\nsix seven eight nine ten");slide("wpm",60);field("pause",5);field("target",12)
        assert "Words: 10" in out() and "Total estimate: 00:00:15" in out() and "3 seconds over target" in out()
        field("target",20);assert "5 seconds below target" in download("Download .txt");save()
        open_tool("captions");assert btn("Download .vtt").is_disabled()
        field("start","00:00:04.000");field("end","00:00:07.000");field("text","Original closing words");btn("Add cue").click()
        field("start","00:00:00.000");field("end","00:00:05.000");field("text","Opening <example> & note");btn("Add cue").click()
        assert "overlaps" in pg.locator(".pusResult").inner_text() and btn("Download .vtt").is_disabled()
        pg.get_by_role("button",name="Edit entry").first.click();field("end","00:00:04.000");btn("Update entry").click()
        assert "2 valid" in pg.locator(".pusResult").inner_text() and not btn("Download .vtt").is_disabled()
        vtt=download("Download .vtt");assert vtt.startswith("WEBVTT\n\n") and vtt.index("00:00:00.000 --> 00:00:04.000")<vtt.index("00:00:04.000 --> 00:00:07.000") and "&lt;example&gt; &amp; note" in vtt
        # Native WebVTT parser accepts the exported file and both cues.
        parsed=pg.evaluate("""async (data)=>{const v=document.createElement('video');const tr=document.createElement('track');tr.kind='captions';tr.srclang='en';tr.src=URL.createObjectURL(new Blob([data],{type:'text/vtt'}));v.append(tr);document.body.append(v);tr.track.mode='hidden';await Promise.race([new Promise((r,j)=>{tr.onload=r;tr.onerror=j}),new Promise((_,j)=>setTimeout(()=>j(Error('track load timeout')),5000))]);const x=[...tr.track.cues].map(c=>[c.startTime,c.endTime,c.text]);v.remove();URL.revokeObjectURL(tr.src);return x}""",vtt)
        assert len(parsed)==2 and parsed[0][0]==0 and parsed[1][1]==7
        save()
        open_tool("chapters");field("start","00:02:00");field("text","Closing notes");btn("Add chapter").click();field("start","00:00:00");field("text","Introduction");btn("Add chapter").click()
        field("start","00:00:00");field("text","Duplicate marker");btn("Add chapter").click();assert btn("Download chapter list .txt").is_disabled();pg.get_by_role("button",name="Remove entry").nth(1).click()
        chapter=download("Download chapter list .txt");assert chapter.index("00:00:00")<chapter.index("00:02:00") and "Duplicate marker" not in chapter;save()
        open_tool("thumbnail");field("headline","Original <Title>");field("subtitle","Practice layout");choose="9:16";select("ratio",choose);slide("x",5)
        assert "cross" in pg.locator(".pusResult").inner_text();slide("x",50);slide("font",44);assert "fit" in pg.locator(".pusResult").inner_text()
        svg=download("Download original SVG");e=ET.fromstring(svg);assert e.attrib["viewBox"]=="0 0 720 1280" and "Original <Title>" in "".join(e.itertext()) and "stroke-dasharray" not in svg;save()
        btn("Reset this tool").click();assert btn("Download original SVG").is_disabled()
        open_tool("readtime");assert "Words: 10" in out()
        assert not errors,errors
        assert not external,external
        pg.screenshot(path=f"/tmp/production-utility-{width}.png",full_page=True)
        ctx.close()
        print(f"PASS {width}x{height}: actual prompter scroll/pause/keyboard, deterministic reading estimate, native VTT parse+overlap guard, sorted chapter duplicates, valid original SVG/safe area, local saves and no external calls")
    b.close()
server.shutdown()
