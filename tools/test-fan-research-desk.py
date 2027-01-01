from playwright.sync_api import sync_playwright
from http.server import ThreadingHTTPServer,SimpleHTTPRequestHandler
from pathlib import Path
import threading,functools,json,os,shutil,tempfile
base=Path(__file__).resolve().parents[1]
shots=Path(tempfile.mkdtemp(prefix='scope-research-qa-'))
class Quiet(SimpleHTTPRequestHandler):
 def log_message(self,*a):pass
s=ThreadingHTTPServer(('127.0.0.1',0),functools.partial(Quiet,directory=str(base)));threading.Thread(target=s.serve_forever,daemon=True).start()
url=f'http://127.0.0.1:{s.server_port}/fan-research-desk.html'
def field(p,key,val):
 loc=p.locator('#rd-'+key)
 if loc.evaluate('(e)=>e.tagName')=='SELECT':loc.select_option(label=val)
 else:loc.fill(val)
def submit(p,label):
 p.get_by_role('button',name=label,exact=True).click()
def fill(p,data):
 for k,v in data.items():field(p,k,v)
def button(p,txt):return p.get_by_role('button',name=txt,exact=True)
def check_layout(p):
 assert p.evaluate('document.documentElement.scrollWidth <= innerWidth+1')
 for el in p.locator('button:visible, input:visible, textarea:visible,select:visible').all():
  r=el.bounding_box()
  if r:assert r['x']>=-1 and r['x']+r['width']<=p.viewport_size['width']+1
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH') or ('/tmp/chromium' if Path('/tmp/chromium').exists() else shutil.which('chromium')),args=['--no-sandbox'])
 for width in [390,1440]:
  p=b.new_page(viewport={'width':width,'height':850},accept_downloads=True,service_workers='block')
  p.context.grant_permissions(['clipboard-read','clipboard-write']);external=[];p.on('request',lambda r:external.append(r.url) if not r.url.startswith(('http://127.0.0.1:','blob:')) else None)
  p.goto(url+'?view=ledger');p.get_by_role('heading',name='Claim & Evidence Ledger').wait_for();check_layout(p)
  button(p,'Add evidence').click();assert p.locator('[aria-invalid=true]').count()>=1
  common={'claim':'A fictional season claim','source':'Example reporting','url':'https://example.org/research','observation':'Source note in my own words <script>literal</script>','relation':'Supports','confidence':'Tentative','gap':'Need additional source'}
  fill(p,common);button(p,'Add evidence').click();assert p.get_by_text('1 / 100 saved').count()==1
  fill(p,{**common,'observation':'A second source challenges the claim','url':'https://example.org/second','relation':'Challenges'});button(p,'Add evidence').click();assert p.get_by_text('2 evidence row(s) · 1 support · 1 challenge · 0 context/unclear').count()==1
  assert p.locator('.rd-card script').count()==0
  p.reload();assert p.get_by_text('2 / 100 saved').count()==1
  assert p.locator('#rd-copy-fallback').is_hidden()
  button(p,'Copy text').click();assert 'A fictional season claim' in p.evaluate('navigator.clipboard.readText()')
  p.get_by_role('button',name='Edit A fictional season claim').first.click();field(p,'gap','Still reviewing');button(p,'Save changes').click();assert p.get_by_text('Still reviewing',exact=True).count()==1
  check_layout(p)
  p.screenshot(path=str(shots/f'ledger-{width}.png'),full_page=True)
  p.get_by_role('link',name='Source Comparison',exact=True).click()
  fields={'topic':'Sports coverage','sourceA':'Source A','urlA':'https://example.org/a','notesA':'First account','provenanceA':'Clearly described','evidenceA':'Partly described','contextA':'Not checked','sourceB':'Source B','urlB':'https://example.org/a','notesB':'Second account','provenanceB':'Partly described','evidenceB':'Clearly described','contextB':'Unclear or missing','difference':'Different focus'}
  fill(p,fields);button(p,'Save comparison').click();assert p.get_by_text('Choose two different source URLs.').is_visible();field(p,'urlB','https://example.org/b');button(p,'Save comparison').click();assert p.locator('.rd-compare').count()==1
  check_layout(p);p.screenshot(path=str(shots/f'compare-{width}.png'),full_page=True)
  p.get_by_role('link',name='Reporting Chronology',exact=True).click()
  shared={'source':'Published example','url':'https://example.org/timeline','context':'Timing documented in source'}
  fill(p,{**shared,'eventDate':'2026-12-31','event':'Later event'});button(p,'Add event').click()
  fill(p,{**shared,'eventDate':'2026-01-01','event':'Earlier event'});button(p,'Add event').click()
  assert p.locator('.rd-entry-list .rd-card h3').first.inner_text()=='2026-01-01 · Earlier event'
  with p.expect_download() as d:button(p,'Download text').click()
  file=d.value.path();body=Path(file).read_text();assert body.index('Earlier event')<body.index('Later event');assert 'Not automatically fact-checked' in body
  check_layout(p)
  p.get_by_role('link',name='Reading List & Citation Builder',exact=True).click()
  fill(p,{'title':'<Example> report','publisher':'Example publisher','url':'https://example.org/citation'});button(p,'Add reference').click();assert p.locator('.rd-citation').inner_text().startswith('Example publisher · “<Example> report.”')
  assert 'Publication date not provided' in p.locator('.rd-citation').inner_text()
  check_layout(p)
  p.get_by_role('link',name='Interview Preparation',exact=True).click()
  fill(p,{'topic':'Film discussion','source':'Example statement','url':'https://example.org/interview','context':'Public background','question':'What motivated that choice?','followup':'Could you give a specific example?'});button(p,'Add question').click();assert p.locator('.rd-entry-list h3').inner_text()=='What motivated that choice?'
  p.once('dialog',lambda d:d.accept());button(p,'Clear this tool').click();assert p.get_by_text('0 / 100 saved').count()==1
  p.get_by_role('link',name='Claim & Evidence Ledger',exact=True).click();assert p.get_by_text('2 / 100 saved').count()==1
  check_layout(p)
  # Detect an independent tab's storage update and refuse overwriting it.
  fill(p,common);p.evaluate("let x=JSON.parse(localStorage.getItem('scopeFanResearchDeskV1'));x.ledger=[];localStorage.setItem('scopeFanResearchDeskV1',JSON.stringify(x))");button(p,'Add evidence').click();assert p.get_by_text('Saved research changed in another tab.',exact=False).is_visible();assert p.evaluate("JSON.parse(localStorage.getItem('scopeFanResearchDeskV1')).ledger.length")==0
  # Explicit recovery gate preserves corrupted prior storage until confirmed.
  p.evaluate("localStorage.setItem('scopeFanResearchDeskV1','{broken')");p.reload();assert p.get_by_text('Some saved research could not be read.',exact=False).is_visible();assert button(p,'Add evidence').is_disabled();assert p.evaluate("localStorage.getItem('scopeFanResearchDeskV1')")=='{broken'
  p.once('dialog',lambda d:d.accept());button(p,'Clear unreadable workspace').click();assert button(p,'Add evidence').is_enabled();assert p.evaluate("localStorage.getItem('scopeFanResearchDeskV1')") is None
  assert external==[],external
  print('PASS',width,'all five local tools + persistence, escaping, export, recovery and zero external requests')
  p.close()
 b.close()
s.shutdown()
