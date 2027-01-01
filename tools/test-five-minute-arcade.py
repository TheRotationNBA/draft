from playwright.sync_api import sync_playwright
from http.server import ThreadingHTTPServer,SimpleHTTPRequestHandler
from pathlib import Path
import functools,threading,os,shutil,tempfile
base=Path(__file__).resolve().parents[1];shots=Path(tempfile.mkdtemp(prefix='scope-five-qa-'))
class Quiet(SimpleHTTPRequestHandler):
 def log_message(self,*a):pass
s=ThreadingHTTPServer(('127.0.0.1',0),functools.partial(Quiet,directory=str(base)));threading.Thread(target=s.serve_forever,daemon=True).start()
url=f'http://127.0.0.1:{s.server_port}/five-minute-arcade.html'
def btn(p,t):return p.get_by_role('button',name=t,exact=True)
def go(p,t):p.get_by_role('link',name=t,exact=True).click()
def check(p):
 assert p.evaluate('document.documentElement.scrollWidth <= innerWidth+1')
 for el in p.locator('button:visible').all():
  r=el.bounding_box()
  if r:assert r['x']>=-1 and r['x']+r['width']<=p.viewport_size['width']+1
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH') or ('/tmp/chromium' if Path('/tmp/chromium').exists() else shutil.which('chromium')),args=['--no-sandbox'])
 for w in [390,1440]:
  p=b.new_page(viewport={'width':w,'height':850},service_workers='block',reduced_motion='reduce',has_touch=(w==390))
  external=[];p.on('request',lambda r:external.append(r.url) if not r.url.startswith('http://127.0.0.1:') else None)
  p.goto(url+'?game=tiles');p.get_by_role('heading',name='Court Tile Slide').wait_for();check(p)
  original=p.locator('.fa-tile').all_text_contents();first_dir=p.evaluate("()=>{let C=ScopeFiveMinute,b=C.tiles(C.day()+'|tiles|0').indexOf(0),i=C.adjacent(b,3)[0];return ({'-3':'ArrowUp','3':'ArrowDown','-1':'ArrowLeft','1':'ArrowRight'})[i-b]}");p.locator('.fa-tiles').focus();p.locator('.fa-tiles').press(first_dir);assert p.get_by_text('Moved tile. 1 moves so far.').is_visible();btn(p,'Restart this puzzle').click();btn(p,'New practice variation').click();assert p.get_by_text('Practice variation 1',exact=False).count()==1;btn(p,'Daily puzzle').click();assert p.locator('.fa-tile').all_text_contents()==original
  solution=p.evaluate("""()=>{const C=ScopeFiveMinute;let a=C.tiles(C.day()+'|tiles|0'),q=[[a,[]]],seen=new Set([a.join('')]);for(let i=0;i<q.length;i++){let [x,path]=q[i];if(C.solved(x))return path;for(let j of C.adjacent(x.indexOf(0),3)){let y=C.moveTile(x,j),k=y.join('');if(!seen.has(k)){seen.add(k);q.push([y,[...path,j]])}}}}""")
  for i in solution:p.locator('.fa-tile[data-cell="'+str(i)+'"]').click()
  assert p.get_by_text('Court reconstructed!',exact=False).is_visible();p.screenshot(path=str(shots/f'tiles-{w}.png'),full_page=True);btn(p,'Restart this puzzle').click();assert p.locator('.fa-tile').all_text_contents()==original
  go(p,'Shape Codebreaker');secret=p.evaluate("ScopeFiveMinute.code(ScopeFiveMinute.day()+'|code|0').map(i=>ScopeFiveMinute.symbols[i].name)");wrong=p.evaluate("ScopeFiveMinute.symbols[(ScopeFiveMinute.code(ScopeFiveMinute.day()+'|code|0')[0]+1)%6].name")
  for _ in range(4):btn(p,wrong).click()
  btn(p,'Check pattern').click();assert p.locator('.fa-attempt').count()==1
  for name in secret:btn(p,name).click()
  btn(p,'Check pattern').click();assert p.get_by_text('Pattern solved in 2 attempts!',exact=True).is_visible();check(p)
  go(p,'Icon Nonogram');cells=p.evaluate("ScopeFiveMinute.nonogram(ScopeFiveMinute.day()+'|nonogram|0').solution");btn(p,'Mark empty').click();empty=cells.index(0);p.locator(f'.fa-cell[data-cell="{empty}"]').click();assert p.locator(f'.fa-cell[data-cell="{empty}"]').get_attribute('aria-label').endswith('marked empty');btn(p,'Fill squares').click()
  for i,x in enumerate(cells):
   if x:p.locator(f'.fa-cell[data-cell="{i}"]').click()
  btn(p,'Check clues').click();assert p.get_by_text('Icon puzzle solved!',exact=False).is_visible();check(p);p.screenshot(path=str(shots/f'nonogram-{w}.png'),full_page=True)
  go(p,'Pattern Recall')
  for i in range(4):
   names=p.evaluate(f"ScopeFiveMinute.pattern(ScopeFiveMinute.day()+'|sequence|0',{i}).map(x=>ScopeFiveMinute.symbols[x].name)")
   btn(p,'Hide pattern and begin').click()
   for n in names:btn(p,n).click()
   if i<3:btn(p,'Next round').click()
  assert p.get_by_text('All four rounds complete!',exact=False).is_visible();check(p)
  go(p,'Field Maze');path=p.evaluate("ScopeFiveMinute.shortest(ScopeFiveMinute.maze(ScopeFiveMinute.day()+'|maze|0')).map(i=>ScopeFiveMinute.dirs[i][2])");assert path
  if w==1440:
   g=p.locator('.fa-maze');g.focus()
   for direction in path:g.press('Arrow'+direction)
  else:
   for direction in path:btn(p,direction).tap()
  assert p.get_by_text('Finish reached in '+str(len(path))+' moves!',exact=False).is_visible();check(p);p.screenshot(path=str(shots/f'maze-{w}.png'),full_page=True)
  assert external==[],external;print('PASS',w,'five distinct solved puzzles, daily/practice/restart, touch/keyboard, zero external requests')
  p.close()
 b.close()
s.shutdown()
