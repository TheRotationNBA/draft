from playwright.sync_api import sync_playwright
from http.server import SimpleHTTPRequestHandler,ThreadingHTTPServer
from pathlib import Path
import threading,functools,os,json
root=Path(__file__).resolve().parents[1]
class Quiet(SimpleHTTPRequestHandler):
 def log_message(self,*args):pass
server=ThreadingHTTPServer(('127.0.0.1',0),functools.partial(Quiet,directory=str(root)))
threading.Thread(target=server.serve_forever,daemon=True).start();base=f'http://127.0.0.1:{server.server_port}'
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH','/tmp/chromium'),args=['--no-sandbox'])
 for w in [390,1440]:
  p=b.new_page(viewport={'width':w,'height':850},accept_downloads=True);errs=[];p.on('pageerror',lambda e:errs.append(str(e)));p.on('dialog',lambda d:d.accept());p.route('https://**/*',lambda r:r.abort());p.add_init_script('Math.random=()=>0.999')
  p.goto(base+'/scope-party.html?tool=quiz');p.get_by_role('heading',name='Custom Quiz editor').wait_for()
  p.get_by_label('Question 1 prompt').fill('What is two plus two?');p.get_by_label('Question 1 option 1').fill('Four')
  p.get_by_role('button',name='Start Custom Quiz').click();p.get_by_role('button',name='Four',exact=True).click();assert p.get_by_text('Correct!',exact=True).is_visible();p.get_by_role('button',name='Next question').click();p.get_by_role('button',name='Clock',exact=True).click();p.get_by_role('button',name='Next question').click();p.get_by_role('button',name='Green',exact=True).click();p.get_by_role('button',name='Finish quiz').click();assert p.get_by_text('Result: 2 / 3 correct').is_visible()
  with p.expect_download() as d:p.get_by_role('button',name='Export game JSON').click()
  data=json.loads(Path(d.value.path()).read_text());assert data['game']['cards'][0]['options'][0]=='Four';data['game']['title']='Imported quiz'
  p.get_by_label('Import Custom Quiz JSON').set_input_files({'name':'quiz.json','mimeType':'application/json','buffer':json.dumps(data).encode()});p.get_by_role('heading',name='Imported quiz').wait_for()
  p.get_by_role('button',name='Matching Pairs',exact=True).click();p.get_by_label('Pair 1 first card').fill('Flower');p.get_by_label('Pair 1 matching card').fill('Petal');p.get_by_role('button',name='Start Matching Pairs').click()
  for i in range(1,9,2):
   p.get_by_role('button',name=f'Hidden card {i}',exact=True).click();p.get_by_role('button',name=f'Hidden card {i+1}',exact=True).click()
  assert p.get_by_text('All pairs found!').is_visible()
  p.get_by_role('button',name='Tier Board',exact=True).click();p.get_by_label('Entry 1',exact=True).fill('Badminton');p.get_by_label('Tier for entry 1').select_option('S')
  with p.expect_download() as d:p.get_by_role('button',name='Download tier board text').click()
  assert 'S: Badminton' in Path(d.value.path()).read_text()
  p.get_by_role('button',name='Scorekeeper',exact=True).click();p.get_by_label('Round 1 team 1 score').fill('12');p.get_by_label('Round 1 team 2 score').fill('4');p.get_by_role('button',name='Add round').click();p.get_by_label('Round 2 team 1 score').fill('3');p.get_by_label('Round 2 team 2 score').fill('10')
  with p.expect_download() as d:p.get_by_role('button',name='Download score sheet text').click()
  assert 'Team One: 15 points' in Path(d.value.path()).read_text()
  p.get_by_role('button',name='Forbidden Words',exact=True).click();p.get_by_label('Card 1 target word').fill('Lighthouse');p.get_by_role('button',name='Start Forbidden Words').click();assert p.locator('.wordcard').count()==0;p.get_by_role('button',name='Reveal clue card').click();assert p.locator('.wordcard').get_by_text('Lighthouse').is_visible();p.get_by_role('button',name='Guessed',exact=True).click();assert p.locator('.wordcard').count()==0;p.get_by_role('button',name='Reveal clue card').click();p.get_by_role('button',name='Pass',exact=True).click();p.get_by_role('button',name='Reveal clue card').click();p.get_by_role('button',name='Guessed',exact=True).click();assert p.get_by_text('2 guessed · 1 passed').is_visible()
  p.reload();assert p.get_by_label('Card 1 target word').input_value()=='Lighthouse'
  p.get_by_role('button',name='Custom Quiz',exact=True).click();assert p.get_by_label('Game title').input_value()=='Imported quiz'
  assert not errs,errs;assert p.evaluate('document.documentElement.scrollWidth<=innerWidth')
  p.screenshot(path=str(root.parent/f'party-{w}.png'),full_page=True);p.close();print('PASS',w)
 b.close()
server.shutdown()
