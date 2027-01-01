"""Actual private feedback route, intercepted external fixture only; no real submission or email."""
import functools,http.server,threading
from pathlib import Path
from playwright.sync_api import sync_playwright
ROOT=Path(__file__).resolve().parent.parent
class Quiet(http.server.SimpleHTTPRequestHandler):
 def log_message(self,*args):pass
server=http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(Quiet,directory=str(ROOT)))
threading.Thread(target=server.serve_forever,daemon=True).start()
base=f'http://127.0.0.1:{server.server_port}'
with sync_playwright() as p:
 browser=p.chromium.launch();ctx=browser.new_context(viewport={'width':390,'height':844},has_touch=True,is_mobile=True)
 page=ctx.new_page();calls=[];reports=[];fail=False
 page.add_init_script("""Object.defineProperty(navigator,'clipboard',{configurable:true,value:{writeText:async t=>window.__copied=t}});Object.defineProperty(navigator,'share',{configurable:true,value:async d=>window.__shared=d});""")
 def fixture(route):
  url=route.request.url
  headers={'access-control-allow-origin':'*','access-control-allow-headers':'*','access-control-allow-methods':'POST,GET,OPTIONS'}
  if route.request.method=='OPTIONS':return route.fulfill(status=204,headers=headers)
  if '/functions/v1/scope-playbook' in url:
   body=route.request.post_data_json;op=body['op'];calls.append(op)
   if op=='submit_inbox':
    payload=body['payload'];assert set(payload)=={'kind','title','body','consent'} and payload['consent'] is False
    if fail:return route.fulfill(status=500,json={'error':'Fixture failure'},headers=headers)
    reports.append({'kind':payload['kind'],'title':payload['title'],'status':'New','reply':'','created':'2027-01-01T00:00:00Z'})
    return route.fulfill(json={'ok':True},headers=headers)
   if op=='my_inbox':return route.fulfill(json=[{'kind':'Ask Nick','title':'Unrelated private question','status':'New'},*reports],headers=headers)
   return route.fulfill(json={},headers=headers)
  return route.fulfill(json={'events':[]},headers=headers)
 page.route('https://**/*',fixture)
 page.goto(base+'/playbook.html?view=Feedback%20%26%20Bug%20Reports',wait_until='domcontentloaded')
 center=page.locator('.feedback-center');center.wait_for()
 assert calls==[],calls
 assert center.get_by_role('heading',name='Feedback & Bug Reports').is_visible()
 center.get_by_label('Report type').select_option('Bug report')
 center.get_by_label('Category',exact=True).select_option('NBA draft and trade')
 center.get_by_label('Affected feature').select_option('NBA Mock Draft Simulator')
 center.get_by_label('Short title (required)').fill('Draft button issue')
 details=center.get_by_label('What happened, or what would make it better? (required)')
 details.fill('Contact a@example.test')
 center.get_by_role('button',name='Prepare report').click()
 center.get_by_text('appears to include',exact=False).wait_for()
 assert calls==[],calls
 details.fill('The next pick does not advance.')
 center.get_by_label('Steps to reproduce (optional)').fill('Open draft and choose a pick.')
 center.get_by_label('Expected result / proposed improvement (optional)').fill('Advance to next team.')
 center.get_by_label('Request a private reply in this browser (optional).',exact=False).check()
 center.get_by_role('button',name='Prepare report').click()
 pre=center.locator('.feedback-report');pre.wait_for();assert 'NBA Mock Draft Simulator' in pre.inner_text()
 send=center.get_by_role('button',name='Send privately to staff');assert send.is_disabled()
 center.get_by_role('button',name='Copy report').click()
 assert 'Draft button issue' in page.evaluate('window.__copied')
 center.get_by_role('button',name='Share report…').click()
 assert 'Draft button issue' in page.evaluate('window.__shared.text')
 assert calls==[],calls
 # Editing after preview invalidates reviewed report and consent.
 details.fill('The next pick does not advance after the first selection.')
 assert not pre.is_visible()
 center.get_by_role('button',name='Prepare report').click()
 assert send.is_disabled()
 center.get_by_label('I reviewed this report and want to send it privately',exact=False).check()
 send.tap()
 center.get_by_text('Private report confirmed',exact=False).wait_for()
 assert calls.count('submit_inbox')==1 and len(reports)==1
 assert send.is_disabled()
 center.get_by_role('heading',name='Draft button issue').wait_for()
 assert 'Unrelated private question' not in center.inner_text()
 for width in [320,390,1440]:
  page.set_viewport_size({'width':width,'height':844})
  assert page.evaluate('document.documentElement.scrollWidth<=innerWidth+1'),width
  assert center.get_by_role('link',name='Open public GitHub issue').get_attribute('href')=='https://github.com/TheRotationNBA/draft/issues/new'
 # Unconfirmed network/API result retains draft and never claims another send.
 center.get_by_label('Short title (required)').fill('Another issue')
 center.get_by_role('button',name='Prepare report').click()
 center.get_by_label('I reviewed this report and want to send it privately',exact=False).check()
 fail=True;send.click();center.get_by_text('Submission was not confirmed.',exact=False).wait_for()
 assert 'Another issue' in pre.inner_text() and len(reports)==1
 assert center.get_by_text('No confirmed send.',exact=True).is_visible()
 ctx.close();browser.close()
server.shutdown()
print('PASS: existing feedback route, mobile, safe validation, preview invalidation, explicit consent, local copy/share, private history and failure honesty')
