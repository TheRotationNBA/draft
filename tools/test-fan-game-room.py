from playwright.sync_api import sync_playwright
from http.server import ThreadingHTTPServer,SimpleHTTPRequestHandler
from pathlib import Path
import functools,threading,os,shutil,tempfile
base=Path(__file__).resolve().parents[1];shots=Path(tempfile.mkdtemp(prefix='scope-game-room-qa-'))
class Quiet(SimpleHTTPRequestHandler):
 def log_message(self,*a):pass
s=ThreadingHTTPServer(('127.0.0.1',0),functools.partial(Quiet,directory=str(base)));threading.Thread(target=s.serve_forever,daemon=True).start()
url=f'http://127.0.0.1:{s.server_port}/fan-game-room.html'
pathJS="""(game)=>{let C=ScopeFanGameRoom,s=C.initial(game,'local:0');function solve(s){if(s.winner===1)return [];if(s.winner)return null;for(let a of C.legal(s)){let p=solve(C.apply(s,a));if(p)return [a,...p]}return null}if(game==='peg')return solve(s);if(game==='boxes')return [['h',0],['h',3],['v',4],['h',2],['h',1],['h',5],['h',4],['v',1],['v',0],['v',3],['v',2],['v',5]];if(game==='four')return [[0],[6],[1],[6],[2],[6],[3]];if(game==='hex')return [[0],[1],[5],[2],[10],[3],[15],[4],[20]];if(game==='merge'){let best=null;for(let seed=1;seed<=100;seed++){let x=C.initial(game,'local:0'),path=[],r=seed;while(!x.winner&&path.length<180){let a=C.legal(x);r=(Math.imul(r,1664525)+1013904223)>>>0;let v=a[r%a.length];x=C.apply(x,v);path.push(v)}if(x.winner===1&&(!best||path.length<best.length))best=path}return best}let a=[];while(!s.winner&&a.length<300){let m=C.legal(s)[0];a.push(m);s=C.apply(s,m)}return a}"""
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH') or ('/tmp/chromium' if Path('/tmp/chromium').exists() else shutil.which('chromium')),args=['--no-sandbox'])
 for w in [390,1440]:
  p=b.new_page(viewport={'width':w,'height':850},service_workers='block',reduced_motion='reduce',has_touch=(w==390));external=[];p.on('request',lambda r:external.append(r.url) if not r.url.startswith('http://127.0.0.1:') else None)
  p.set_default_timeout(6000)
  def press(key):
   x=p.locator('[data-focus="'+key+'"]')
   if w==390:x.tap()
   else:x.click()
  for game in ['boxes','flip','checkers','four','nim','merge','solitaire','peg','hex','bowls']:
   p.goto(url+'?game='+game);p.locator('.fr-status').wait_for();assert p.evaluate('document.documentElement.scrollWidth <= innerWidth+1'),game;path=p.evaluate(pathJS,game);assert path,game
   for a in path:
    if game=='boxes':press(a[0]+'-'+str(a[1]))
    elif game=='four':press('drop-'+str(a[0]))
    elif game=='nim':press('pile-'+str(a[0])+'-'+str(a[1]-1))
    elif game=='merge':press('dir-'+str(a[0]))
    elif game=='bowls':press('bowl-'+str(a[0]))
    elif game in ['checkers','solitaire','peg']:
     if not p.locator('[data-focus="cell-'+str(a[0])+'"]').get_attribute('class').endswith('selected'):press('cell-'+str(a[0]))
     press('cell-'+str(a[1]))
    else:press('cell-'+str(a[0]))
   result=p.locator('.fr-status').inner_text();assert ('wins!' in result or 'Puzzle complete!' in result or 'Game drawn.' in result),(game,result)
   p.screenshot(path=str(shots/f'{game}-{w}.png'),full_page=True);p.get_by_role('button',name='Restart this game').click();assert p.locator('.fr-status').inner_text().endswith('0 moves');assert p.evaluate('document.documentElement.scrollWidth <= innerWidth+1')
   print('PASS',w,game,result,flush=True)
  assert external==[],external;p.close()
 b.close()
s.shutdown()
