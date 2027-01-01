"""Exhaustively verify all 300 public detail cards, exact video links, poster loading and responsive width on both phone and desktop. Local isolated fixture, no external traffic or account writes."""
import asyncio, functools, json, os, threading
from pathlib import Path
from urllib.parse import urlsplit
from http.server import SimpleHTTPRequestHandler,ThreadingHTTPServer
from playwright.async_api import async_playwright
ROOT=Path(__file__).resolve().parents[1]
ROWS=json.loads((ROOT/'qa/public-300-guide-manifest.json').read_text())['features']
assert len(ROWS)==300 and len({x['id'] for x in ROWS})==300
class Quiet(SimpleHTTPRequestHandler):
 def log_message(self,*a):pass
s=ThreadingHTTPServer(('127.0.0.1',0),functools.partial(Quiet,directory=str(ROOT)));threading.Thread(target=s.serve_forever,daemon=True).start()
base=f'http://127.0.0.1:{s.server_port}/'
async def worker(b,width,rows):
 ctx=await b.new_context(viewport={'width':width,'height':850},reduced_motion='reduce',service_workers='block')
 p=await ctx.new_page();await p.route('https://**/*',lambda r:r.abort())
 errors=[];p.on('pageerror',lambda e:errors.append(str(e)));p.set_default_timeout(12000);verified=[]
 for row in rows:
  id=row['id'];errors.clear()
  await p.goto(base+'features.html?feature='+id,wait_until='domcontentloaded',timeout=30000)
  focus=p.locator('.featureFocus');await focus.wait_for(state='visible')
  assert (await focus.locator('h2').inner_text()).strip()==row['name'],id
  img=focus.locator('.featurePreview > img');await img.wait_for(state='visible')
  expected='./tutorials/'+row['tutorial']+'.jpg'
  assert await img.get_attribute('src')==expected,(id,expected,await img.get_attribute('src'))
  await p.wait_for_function("()=>{const a=document.querySelector('.featureFocus .featurePreview > img');return a&&a.complete&&a.naturalWidth>0}")
  assert await focus.get_by_role('link',name='Watch tutorial',exact=True).get_attribute('href')=='./tutorials.html?view='+row['tutorial'],id
  direct=await focus.get_by_role('link',name='Open feature →',exact=True).get_attribute('href')
  expected_direct='./index.html'+row['route'] if row['route'].startswith('?sport=') else row['route'];assert direct==expected_direct,(id,direct,expected_direct)
  if not direct.startswith('https://'):
   file=urlsplit(direct).path.lstrip('./') or 'index.html'
   assert (ROOT/file).is_file(),(id,direct)
  assert await p.evaluate('document.documentElement.scrollWidth<=innerWidth'),(width,id)
  assert not errors,(id,errors)
  verified.append(id)
 await ctx.close()
 return verified
async def run():
 async with async_playwright() as pw:
  b=await pw.chromium.launch(executable_path=os.getenv('CHROMIUM_PATH') or None,args=['--no-sandbox'])
  for width in [390,1440]:
   lanes=6;parts=await asyncio.gather(*[worker(b,width,ROWS[i::lanes]) for i in range(lanes)])
   flattened=[v for part in parts for v in part]
   assert len(flattened)==300 and set(flattened)=={x['id'] for x in ROWS}
   print(f'PASS {width}px all 300 feature details, posters, video links, exact open routes and no overflow/errors',flush=True)
  await b.close()
try:asyncio.run(run())
finally:s.shutdown()
