from playwright.sync_api import sync_playwright
from http.server import ThreadingHTTPServer,SimpleHTTPRequestHandler
from pathlib import Path
import functools,threading,os,shutil,tempfile
base=Path(__file__).resolve().parents[1];shots=Path(tempfile.mkdtemp(prefix='scope-venue-qa-'))
class Quiet(SimpleHTTPRequestHandler):
 def log_message(self,*a):pass
s=ThreadingHTTPServer(('127.0.0.1',0),functools.partial(Quiet,directory=str(base)));threading.Thread(target=s.serve_forever,daemon=True).start()
url=f'http://127.0.0.1:{s.server_port}/fan-venue-ops.html'
def fill(p,d):
 for k,v in d.items():
  loc=p.locator('#vo-field-'+k)
  if loc.evaluate('(e)=>e.tagName')=='SELECT':loc.select_option(label=v)
  else:loc.fill(str(v))
def btn(p,t):return p.get_by_role('button',name=t,exact=True)
def go(p,t):p.get_by_role('link',name=t,exact=True).click()
def check(p):
 assert p.evaluate('document.documentElement.scrollWidth <= innerWidth+1')
 for el in p.locator('button:visible, input:visible, textarea:visible,select:visible').all():
  r=el.bounding_box()
  if r:assert r['x']>=-1 and r['x']+r['width']<=p.viewport_size['width']+1
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH') or ('/tmp/chromium' if Path('/tmp/chromium').exists() else shutil.which('chromium')),args=['--no-sandbox'])
 for w in [390,1440]:
  p=b.new_page(viewport={'width':w,'height':850},accept_downloads=True,service_workers='block')
  p.context.grant_permissions(['clipboard-read','clipboard-write']);external=[];p.on('request',lambda r:external.append(r.url) if not r.url.startswith(('http://127.0.0.1:','blob:')) else None)
  p.goto(url+'?view=layout');p.get_by_role('heading',name='Seat-block Sketch').wait_for()
  a={'name':'Fictional A','gridRow':1,'gridCol':2,'rows':5,'seats':8,'color':'Mint'};fill(p,a);btn(p,'Add seat block').click();assert p.get_by_role('img',name='Fictional seat-block grid sketch').count()==1 and '40 modeled seats' in p.locator('#vo-svg-desc').text_content()
  fill(p,{**a,'name':'Fictional B'});btn(p,'Add seat block').click();assert p.get_by_text('That grid slot already has a block.',exact=False).is_visible();fill(p,{'gridRow':2,'gridCol':1,'rows':4,'seats':6,'color':'Pink'});btn(p,'Add seat block').click();assert '24 modeled seats' in p.locator('#vo-svg-desc').text_content()
  p.reload();assert p.get_by_text('2 / 16 records saved').count()==1
  p.get_by_role('button',name='Edit Fictional A',exact=True).click();fill(p,{'rows':6});btn(p,'Save changes').click();assert '48 modeled seats' in p.locator('#vo-svg-desc').text_content()
  btn(p,'Copy plan').click();assert 'Modeled seat count: 48' in p.evaluate('navigator.clipboard.readText()');check(p);p.screenshot(path=str(shots/f'layout-{w}.png'),full_page=True)
  go(p,'Check-in Arithmetic Sandbox');a={'name':'Toy example','arrivals':80,'desks':2,'rate':3,'minutes':10};fill(p,a);btn(p,'Save arithmetic scenario').click();assert p.get_by_text('Processed',exact=True).locator('..').inner_text()=='Processed\n60';assert p.get_by_text('Remaining',exact=True).locator('..').inner_text()=='Remaining\n20';check(p)
  go(p,'Parallel Room Run-of-Show');a={'title':'Fictional session A','room':'Blue room','start':'10:00','end':'11:00','handoff':'Sample handoff'};fill(p,a);btn(p,'Add room session').click();fill(p,{**a,'title':'Fictional session B','start':'10:30','end':'11:30'});btn(p,'Add room session').click();assert p.get_by_text('Overlapping room pairs',exact=True).locator('..').inner_text().endswith('1');p.get_by_role('button',name='Edit Fictional session B').click();fill(p,{'start':'11:00','end':'12:00'});btn(p,'Save changes').click();assert p.get_by_text('Overlapping room pairs',exact=True).locator('..').inner_text().endswith('0');check(p)
  go(p,'Crew Rotation Planner');a={'alias':'Sample A','role':'Practice host','start':'10:00','end':'11:00'};fill(p,a);btn(p,'Add crew shift').click();fill(p,{**a,'role':'Practice helper','start':'10:30','end':'11:30'});btn(p,'Add crew shift').click();fill(p,{**a,'alias':'Sample B','start':'10:30','end':'11:00'});btn(p,'Add crew shift').click();assert p.get_by_text('Overlapping alias pairs',exact=True).locator('..').inner_text().endswith('1');assert p.get_by_text('2 / 2 · target met',exact=True).count()==1
  p.locator('#vo-target').fill('3');btn(p,'Set fictional target').click();assert p.get_by_text('2 / 3 · below target',exact=True).count()==1;check(p);p.screenshot(path=str(shots/f'crew-{w}.png'),full_page=True)
  go(p,'Equipment Load-in Checklist');a={'name':'Sample clipboards','zone':'Invented room','planned':10,'loaded':8,'returned':9,'note':'Sample notes'};fill(p,a);btn(p,'Add equipment item').click();assert p.get_by_text('Returned cannot exceed loaded.',exact=True).is_visible();fill(p,{'returned':3});btn(p,'Add equipment item').click();assert p.get_by_text('Not loaded',exact=True).last.locator('..').inner_text()=='Not loaded\n2';assert p.get_by_text('Not returned',exact=True).last.locator('..').inner_text()=='Not returned\n5'
  with p.expect_download() as d:btn(p,'Download plan').click()
  assert 'Not loaded: 2 · Not returned: 5' in Path(d.value.path()).read_text()
  p.once('dialog',lambda dia:dia.accept());btn(p,'Clear this tool').click();assert p.get_by_text('0 / 50 records saved').count()==1
  go(p,'Seat-block Sketch');assert p.get_by_text('2 / 16 records saved').count()==1;check(p)
  # Toggle cross-tab and corrupted storage protection.
  fill(p,{'name':'Fictional C','gridRow':4,'gridCol':4,'rows':4,'seats':4,'color':'Gold'});p.evaluate("let x=JSON.parse(localStorage.getItem('scopeFanVenueOpsV1'));x.layout=[];localStorage.setItem('scopeFanVenueOpsV1',JSON.stringify(x))");btn(p,'Add seat block').click();assert p.get_by_text('Saved entries changed in another tab.',exact=False).is_visible();assert p.evaluate("JSON.parse(localStorage.getItem('scopeFanVenueOpsV1')).layout.length")==0
  p.evaluate("localStorage.setItem('scopeFanVenueOpsV1','{broken')");p.reload();assert btn(p,'Add seat block').is_disabled();assert p.evaluate("localStorage.getItem('scopeFanVenueOpsV1')")=='{broken';p.once('dialog',lambda dia:dia.accept());btn(p,'Clear unreadable workspace').click();assert btn(p,'Add seat block').is_enabled();assert external==[],external
  print('PASS',w,'all 5 tools, conflicts, model outputs, guards, export/copy, and zero external requests')
  p.close()
 b.close()
s.shutdown()
