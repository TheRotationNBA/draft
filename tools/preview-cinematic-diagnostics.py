from playwright.sync_api import sync_playwright
from http.server import SimpleHTTPRequestHandler,ThreadingHTTPServer
from pathlib import Path
import threading,base64,json
ROOT=Path(__file__).resolve().parents[1]
class Quiet(SimpleHTTPRequestHandler):
 def __init__(self,*a,**k):super().__init__(*a,directory=str(ROOT),**k)
 def log_message(self,*_):pass
server=ThreadingHTTPServer(('127.0.0.1',0),Quiet)
threading.Thread(target=server.serve_forever,daemon=True).start()
base=f'http://127.0.0.1:{server.server_port}/'
def emit(tag,data):
 b=base64.b64encode(data).decode()
 for start in range(0,len(b),180):print(f'CINE_{tag}:{b[start:start+180]}',flush=True)
with sync_playwright() as pw:
 browser=pw.chromium.launch()
 for width,height,tag in [(1440,1120,'DESKTOP'),(390,844,'MOBILE')]:
  p=browser.new_page(viewport={'width':width,'height':height},has_touch=width<600,service_workers='block')
  p.emulate_media(reduced_motion='reduce')
  p.route('https://**',lambda r:r.abort())
  p.goto(base+'football.html#home',wait_until='domcontentloaded')
  p.locator('#sports-hq .fsBroadcastGrid').wait_for()
  p.locator('#sports-hq .fsFeaturedPhoto').scroll_into_view_if_needed()
  p.wait_for_function("document.querySelector('.fsFeaturedPhoto').complete && document.querySelector('.fsFeaturedPhoto').naturalWidth>0")
  p.locator('#castleSpotlight .fsCastlePhoto').scroll_into_view_if_needed()
  p.wait_for_function("document.querySelector('.fsCastlePhoto').complete && document.querySelector('.fsCastlePhoto').naturalWidth>0")
  p.evaluate('window.scopeScrollTo?window.scopeScrollTo(0,0):window.scrollTo(0,0)')
  p.wait_for_timeout(200)
  data=p.screenshot(type='jpeg',quality=72)
  Path('artifacts').mkdir(exist_ok=True);Path(f'artifacts/{tag}-top.jpg').write_bytes(data);emit(tag+'_TOP',data)
  if width>=1000:
   p.locator('#sports-hq .fsBroadcastGrid').scroll_into_view_if_needed()
   data=p.screenshot(type='jpeg',quality=72)
   Path(f'artifacts/{tag}-stage.jpg').write_bytes(data);emit(tag+'_STAGE',data)
  else:
   p.locator('#castleSpotlight').scroll_into_view_if_needed()
   data=p.screenshot(type='jpeg',quality=72)
   Path(f'artifacts/{tag}-stage.jpg').write_bytes(data);emit(tag+'_STAGE',data)
  card=p.locator('#castleSpotlight')
  card.get_by_role('button',name='Show Dylan Harper').click(timeout=5000)
  p.wait_for_function("document.querySelector('.fsCastlePhoto').complete && document.querySelector('.fsCastlePhoto').naturalWidth>0")
  try:card.get_by_role('button',name='Next Spurs spotlight player').click(timeout=3000)
  except Exception as e:
   print('DEBUG_FAIL',width,str(e)[:1500],flush=True)
   print('DEBUG_LAYOUT',json.dumps(p.evaluate("""async()=>{const fn=()=>{let o={scrollY,bodyScroll:document.body.scrollTop}; for(const sel of ['#home','#sports-hq','.fsBroadcastGrid','.fsFeatured','#castleSpotlight','.fsCastleFigure','.fsCastleCopy','.fsSpursControls','.fsSpursArrow','.fsSpursChoice','.fsCastlePhoto']){let e=document.querySelector(sel),r=e.getBoundingClientRect(),s=getComputedStyle(e);o[sel]=[r.x,r.y,r.width,r.height,s.transform,s.gridTemplateRows,s.animationName,s.position]}return o};let ar=[];for(let n=0;n<8;n++){ar.push(fn());await new Promise(r=>setTimeout(r,55))}return ar}""")),flush=True)
  p.close()
 browser.close()
server.shutdown()
