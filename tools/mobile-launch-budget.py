"""Repeatable mobile lab diagnostics for the public Full Scope shell.

Run in a clean checkout: python -m pip install playwright; python -m playwright install chromium
python tools/mobile-launch-budget.py --output /tmp/full-scope-mobile.json
No external requests, visitor IDs, analytics beacons, account attempts or persistent browser profile.
This is not a field Core Web Vitals or engagement report.
"""
import argparse, functools, gzip, http.server, json, mimetypes, os, statistics, sys, threading
from pathlib import Path
from urllib.parse import urlsplit
from playwright.sync_api import sync_playwright, TimeoutError as PlaywrightTimeout

ROOT=Path(__file__).resolve().parent.parent
ROUTES=[
 ('home','football.html#home','.scope-next-bar','more'),
 ('nba-draft','index.html?sport=basketball#mock','.scope-next-bar','more'),
 ('nfl-draft','football.html#draft','.scope-next-bar','more'),
 ('sports-hq','sports-center.html?view=explore&league=NBA','.scope-next-bar','more'),
 ('start-here','start-here.html','.scope-next-bar','more'),
 ('account-gate','scope-account.html','#account-status','gate'),
]
# Proposed internal launch budgets in a single fixed lab profile; report-only unless --strict.
BUDGETS={'fcp_ms':3000,'lcp_ms':4000,'shell_ready_ms':6500,'cls_early':0.1,
         'document_kib':600,'transfer_kib':1500,'more_dialog_ms':800}
TEXT={'.html','.js','.cjs','.css','.json','.svg','.txt','.md','.webmanifest'}
@functools.lru_cache(maxsize=128)
def compressed(path):
 return gzip.compress(Path(path).read_bytes(),compresslevel=5,mtime=0)
class Static(http.server.SimpleHTTPRequestHandler):
 def log_message(self,*args): pass
 def do_GET(self):
  path=Path(self.translate_path(self.path))
  try:
   if not path.is_file():return self.send_error(404)
   raw=path.read_bytes()
   usegzip=path.suffix.lower() in TEXT and len(raw)>1024 and 'gzip' in self.headers.get('Accept-Encoding','')
   body=compressed(str(path)) if usegzip else raw
   mime=mimetypes.guess_type(str(path))[0] or 'application/octet-stream'
   self.send_response(200);self.send_header('Content-Type',mime)
   self.send_header('Content-Length',str(len(body)));self.send_header('Cache-Control','no-store')
   if usegzip:self.send_header('Content-Encoding','gzip');self.send_header('Vary','Accept-Encoding')
   self.end_headers();self.wfile.write(body)
  except (BrokenPipeError,ConnectionResetError):pass
  except OSError:self.send_error(500)

OBSERVERS=r"""
(()=>{const lab={lcp:null,cls:0,windowScore:0,windowStart:0,lastShift:0,longTasks:0,longBlockingMs:0,supported:[],shifts:[]};window.__scopeLab=lab;performance.setResourceTimingBufferSize(5000);
function observe(type,visit){try{new PerformanceObserver(list=>{for(const e of list.getEntries())visit(e)}).observe({type,buffered:true});lab.supported.push(type)}catch{}}
observe('largest-contentful-paint',e=>lab.lcp=e.startTime);
observe('layout-shift',e=>{if(e.hadRecentInput)return;if(!lab.windowStart||e.startTime-lab.lastShift>1000||e.startTime-lab.windowStart>5000){lab.windowStart=e.startTime;lab.windowScore=0}lab.windowScore+=e.value;lab.lastShift=e.startTime;lab.cls=Math.max(lab.cls,lab.windowScore);if(e.value>=.02){const clean=v=>typeof v==='string'&&/^[A-Za-z0-9_-]{1,42}$/.test(v)?v:'';const rec={ms:Math.round(e.startTime),value:Math.round(e.value*1000)/1000,sources:(e.sources||[]).slice(0,6).map(x=>{const node=x.node,rect=r=>r?{x:Math.round(r.x),y:Math.round(r.y),w:Math.round(r.width),h:Math.round(r.height)}:null;return {tag:clean(node?.tagName||''),id:clean(node?.id||''),classes:[...(node?.classList||[])].slice(0,4).map(clean).filter(Boolean),from:rect(x.previousRect),to:rect(x.currentRect)}})};lab.shifts.push(rec);lab.shifts.sort((a,b)=>b.value-a.value);lab.shifts=lab.shifts.slice(0,8)}});
observe('longtask',e=>{lab.longTasks++;lab.longBlockingMs+=Math.max(0,e.duration-50)});
})();
"""
SNAPSHOT=r"""base=>{const n=performance.getEntriesByType('navigation')[0],r=performance.getEntriesByType('resource').filter(e=>e.name.startsWith(base)),p=performance.getEntriesByType('paint'),lab=window.__scopeLab||{},kib=b=>Math.round((b||0)/1024*10)/10;
const resources={};for(const e of r){const path=new URL(e.name).pathname,type=/\.(?:js|mjs|cjs)$/.test(path)?'script':/\.css$/.test(path)?'style':/\.(?:png|webp|jpg|jpeg|gif|svg|avif)$/.test(path)?'image':/\.json$/.test(path)?'data':'other';resources[type]=(resources[type]||0)+e.transferSize}
return{fcp_ms:Math.round(p.find(e=>e.name==='first-contentful-paint')?.startTime||0)||null,lcp_ms:lab.lcp===null?null:Math.round(lab.lcp),cls_early:lab.supported?.includes('layout-shift')?Math.round(lab.cls*1000)/1000:null,dom_content_loaded_ms:n?Math.round(n.domContentLoadedEventEnd)||null:null,load_ms:n?Math.round(n.loadEventEnd)||null:null,document_kib:kib(n?.transferSize),transfer_kib:kib((n?.transferSize||0)+r.reduce((v,e)=>v+e.transferSize,0)),local_resources:r.length,resource_kib:Object.fromEntries(Object.entries(resources).map(([k,v])=>[k,kib(v)])),long_tasks:lab.supported?.includes('longtask')?lab.longTasks:null,long_task_blocking_ms:lab.supported?.includes('longtask')?Math.round(lab.longBlockingMs):null,observed_until_ms:Math.round(performance.now()),layout_shift_sources:lab.shifts||[]}}"""
def sample(browser,base,route,args,index):
 name,path,ready,interaction=route
 # New private, nonpersistent browser context on every repetition; no SW or HTTP cache.
 ctx=browser.new_context(viewport={'width':args.width,'height':844},device_scale_factor=2,is_mobile=True,has_touch=True,reduced_motion='reduce',service_workers='block')
 page=ctx.new_page()
 blocked={'requests':0}; errors=[]
 def intercept(r):
  if r.request.url.startswith(base+'/'):return r.continue_()
  blocked['requests']+=1
  return r.abort()
 page.route('**/*',intercept)
 page.on('pageerror',lambda _:errors.append('page-error')) # no raw error/URL/identity uploaded
 page.add_init_script(OBSERVERS)
 cdp=ctx.new_cdp_session(page)
 cdp.send('Network.enable')
 cdp.send('Network.setCacheDisabled',{'cacheDisabled':True})
 cdp.send('Emulation.setCPUThrottlingRate',{'rate':args.cpu})
 cdp.send('Network.emulateNetworkConditions',{'offline':False,'latency':args.latency,'downloadThroughput':args.down*1000/8,'uploadThroughput':args.up*1000/8,'connectionType':'cellular4g'})
 out={'route':name,'repetition':index,'status':'ok','more_dialog_ms':None}
 try:
  response=page.goto(base+'/'+path,wait_until='domcontentloaded',timeout=90000)
  if not response or not response.ok:raise RuntimeError('Document unavailable')
  page.locator(ready).wait_for(state='visible',timeout=45000)
  if interaction=='gate':
   page.get_by_text('Sign in to an approved account.',exact=False).wait_for(timeout=15000)
   if page.locator('#account-cloud').is_visible():raise RuntimeError('Private account state exposed without sign-in')
   if not page.locator('#account-login').get_by_text('No public registration',exact=False).is_visible():raise RuntimeError('Invite-only sign-in notice missing')
  out['shell_ready_ms']=round(page.evaluate('performance.now()'))
  # Observation window is fixed and ends before any synthetic interaction (early lab LCP/CLS).
  page.wait_for_timeout(args.settle_ms)
  out.update(page.evaluate(SNAPSHOT,base+'/'))
  if interaction=='more':
   popup=page.locator('#scopePopup[open] #scopeLater')
   out['newsletter_prompt']=bool(popup.count())
   if popup.count():popup.click()
   start=page.evaluate('performance.now()')
   page.locator('.scope-next-bar').get_by_role('button',name='More',exact=True).tap(timeout=15000)
   page.locator('.scope-next-dialog').wait_for(state='visible',timeout=10000)
   page.evaluate('new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))')
   out['more_dialog_ms']=round(page.evaluate('performance.now()')-start)
   page.locator('.scope-next-dialog').get_by_role('button',name='Close',exact=True).click()
  # Geometry sanity check for mobile. No force-clicks or weakened controls.
  out['horizontal_fit']=page.evaluate('document.documentElement.scrollWidth<=innerWidth+1&&document.body.scrollWidth<=document.body.clientWidth+1')
  if not out['horizontal_fit']:out['status']='failed_geometry'
 except (PlaywrightTimeout,RuntimeError) as e:
  out['status']='failed_shell_or_interaction'
  out['failure_type']=type(e).__name__ # do not store URLs or raw trace
 finally:
  out['blocked_external_requests']=blocked['requests'];out['page_errors']=len(errors)
  ctx.close()
 return out

def main():
 p=argparse.ArgumentParser(description=__doc__)
 p.add_argument('--output',default='mobile-launch-baseline.json');p.add_argument('--repeat',type=int,choices=range(1,6),default=1);p.add_argument('--width',type=int,choices=[320,390,412],default=390)
 p.add_argument('--cpu',type=float,default=4);p.add_argument('--down',type=int,default=1600,help='Kbps');p.add_argument('--up',type=int,default=750,help='Kbps');p.add_argument('--latency',type=int,default=150,help='milliseconds');p.add_argument('--settle-ms',type=int,default=2500)
 p.add_argument('--routes',nargs='+',choices=[r[0] for r in ROUTES],default=[r[0] for r in ROUTES]);p.add_argument('--strict',action='store_true',help='Fail on proposed budget misses; default reports warnings only')
 args=p.parse_args()
 if args.cpu<1 or args.down<100 or args.up<100 or args.latency<0 or args.settle_ms<1000:p.error('Invalid lab profile.')
 server=http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(Static,directory=str(ROOT)))
 threading.Thread(target=server.serve_forever,daemon=True).start();base=f'http://127.0.0.1:{server.server_port}'
 results=[]
 try:
  with sync_playwright() as pw:
   browser=pw.chromium.launch();version=browser.version
   for route in ROUTES:
    if route[0] not in args.routes:continue
    for i in range(1,args.repeat+1):
     v=sample(browser,base,route,args,i);results.append(v);print('SAMPLE '+json.dumps(v,sort_keys=True),flush=True)
   browser.close()
 finally:server.shutdown();server.server_close()
 summary=[]
 for route in args.routes:
  rows=[r for r in results if r['route']==route]
  median={k:round(statistics.median([r[k] for r in rows if isinstance(r.get(k),(int,float))]),2) for k in BUDGETS if any(isinstance(r.get(k),(int,float)) for r in rows)}
  misses=[{'metric':k,'observed':v,'budget':BUDGETS[k]} for k,v in median.items() if v>BUDGETS[k]]
  missing=[k for k in BUDGETS if k not in median and not(k=='more_dialog_ms' and route=='account-gate')]
  item={'route':route,'median':median,'budget_misses':misses,'unobserved_metrics':missing,'functional_pass':all(r['status']=='ok' for r in rows)}
  summary.append(item);print('BUDGET '+json.dumps(item,sort_keys=True),flush=True)
 report={'scope':'Synthetic cold public shell only; no field visitor data or INP measurement','browser':'Chromium '+version,'profile':{'viewport':[args.width,844],'cpu_slowdown':args.cpu,'down_kbps':args.down,'up_kbps':args.up,'latency_ms':args.latency,'settle_ms':args.settle_ms,'repeat':args.repeat,'gzip_local_text':True,'external_network':'blocked','service_workers':'blocked','cache':'disabled'},'budgets':BUDGETS,'results':results,'summary':summary,'field_core_web_vitals':'unobserved','real_visitor_engagement':'unobserved','auth_pilot':'invite-only; signed-out shell measured without real account activity'}
 Path(args.output).write_text(json.dumps(report,indent=2)+'\n')
 fail=any(not x['functional_pass'] for x in summary) or args.strict and any(x['budget_misses'] or x['unobserved_metrics'] for x in summary)
 return int(bool(fail))
if __name__=='__main__':sys.exit(main())
