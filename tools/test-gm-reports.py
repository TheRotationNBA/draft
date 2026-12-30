"""Browser component test of production GM report renderer with finalized synthetic records."""
from pathlib import Path
from playwright.sync_api import sync_playwright
import os
s=(Path(__file__).resolve().parents[1]/'fantasy.js').read_text()
engine=s[:s.index("if(typeof document!=='undefined')")]
start=s.index('function attachReportHistory(')
renderer=s[start:s.index('\nconst costOf=',start)]
fixture="""
const $=id=>document.getElementById(id),period='Week',sport='NFL',room='QA-REPORT',me=1;
let reportSelection=null;
const esc=v=>String(v).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('"','&quot;');
const sel=(id,opts,v)=>'<select id="'+id+'">'+opts.map(([k,label])=>'<option value="'+k+'" '+(k===v?'selected':'')+'>'+esc(label)+'</option>').join('')+'</select>';
const btn=(id,t)=>'<button id="'+id+'">'+esc(t)+'</button>';
const on=(id,fn)=>$(id).onclick=fn,team=i=>'Team '+i,playoff=j=>j===2,withMedian=()=>true;
const sum=x=>x.reduce((a,b)=>a+b,0),results=rec=>rec.matches,points=(rec,i)=>rec.totals[i];
const activeFor=(rec,i)=>rec.active[i]||[],rawScore=(rec,name)=>[rec.raw[name]];
let d={yr:1,title:'Test League',names:['Team 1','Team 2'],rules:{mode:'Points',config:{format:'Classic'}},past:[
 {matches:[[1,2,88,55]],totals:{1:88,2:55},active:{1:['QA Starter']},raw:{'QA Starter':20}},
 {matches:[[1,2,32,70]],totals:{1:32,2:70},active:{1:['QA Starter']},raw:{'QA Starter':12}},
 {matches:[],totals:{},active:{},raw:{}}
]};
function redraw(){document.getElementById('fixture').replaceChildren();attachReportHistory(document.getElementById('fixture'),d.past.length)}
"""
with sync_playwright() as p:
    opts={'headless':True,'args':['--no-sandbox']}
    if os.environ.get('LOCAL_CHROMIUM'):opts['executable_path']=os.environ['LOCAL_CHROMIUM']
    browser=p.chromium.launch(**opts)
    page=browser.new_page(accept_downloads=True,viewport={'width':390,'height':844})
    errors=[]
    page.on('pageerror',lambda e:errors.append(str(e)))
    page.set_content('<main id="fixture"></main>')
    page.add_script_tag(content=engine+fixture+renderer+'\nredraw();')
    page.get_by_text('Your team was not participating',exact=False).wait_for()
    assert page.locator('#pngF').is_disabled()
    page.locator('#reportPeriod').select_option('0')
    page.get_by_text('Week 1 · Grade A',exact=True).wait_for()
    page.get_by_text('QA Starter · 20 pts',exact=True).wait_for()
    page.evaluate('redraw()');assert page.locator('#reportPeriod').input_value()=='0'
    with page.expect_download() as png:page.locator('#pngF').click()
    assert png.value.suggested_filename=='Our-GM-NFL-Week-1.png'
    assert Path(png.value.path()).read_bytes()[:8]==b'\x89PNG\r\n\x1a\n'
    with page.expect_download() as csv:page.locator('#reportCSV').click()
    contents=Path(csv.value.path()).read_text()
    assert 'Week 1' in contents and 'Week 2' in contents and 'Week 3' in contents and 'not participating' in contents
    page.locator('#reportPeriod').select_option('1')
    page.get_by_text('Week 2 · Grade C',exact=True).wait_for()
    assert not errors,errors
    browser.close()
print('PASS: finalized report history browser selection, missing score, PNG and CSV downloads')
