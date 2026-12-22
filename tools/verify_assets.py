"""Compare saved contracts with linked team sheets and check portrait downloads."""
import re
import html as markup
import unicodedata

def canonical(n):
    key = re.sub('[^a-z]', '', unicodedata.normalize('NFD',n.lower()))
    key = re.sub('(jr|sr|iii|ii)$','',key)
    return {'nicclaxton':'nicolasclaxton','zackaustin':'zachaustin','ronaldholland':'ronholland',
            'bubcarrington':'carltoncarrington','alexsarr':'alexandresarr','boneshyland':'nahshonboneshyland',
            'yanghansen':'hansenyang','svimykhailiuk':'sviatoslavmykhailiuk','yanickonanniederhauser':'yanicniederhauser',
            'camchristie':'cameronchristie','davidjonesgarcia':'davidjones'}.get(key,key)

def clean(x):
    return ' '.join(markup.unescape(re.sub('<[^>]+>', '', x)).split())

def money(x):
    return int(x.replace(',','').replace('$',''))

def read_sheet(source):
    if '2026-27' not in source: raise ValueError('Wrong season')
    summary=' '.join(re.sub('<[^>]*>',' ',source).split())
    amounts=[money(re.search(label+r'\s*:\s*(-?\$[\d,]+)',summary)[1]) for label in ['CAP HIT','CAP ROOM','LUXURY TAX ROOM','1ST APRON ROOM','2ND APRON ROOM']]
    hard=re.search('HARD CAPPED : (No|1st Apron|2nd Apron)',summary)[1]
    hard=0 if hard=='No' else int(hard[0])
    players={}
    for tr in re.findall(r'<tr\b[^>]*>(.*?)</tr>',source,re.S):
        cells=re.findall(r'<td\b[^>]*>(.*?)</td>',tr,re.S)
        if len(cells)!=12 or clean(cells[1]) not in ('Roster','Two-Way','Inactive List'): continue
        key=canonical(' '.join(reversed(clean(cells[0]).split(', '))))
        if key in players:raise ValueError('Name collision '+key)
        years=[]
        for cell in cells[6:]:
            val=clean(cell).replace(',','')
            m=re.match(r'^([PT]?)\$(\d+)',val)
            if m: val=m[1]+m[2]
            elif val not in ('','UFA','RFA','UFA (WAIVED)'): raise ValueError('Unknown contract status')
            years.append(val)
        if not re.fullmatch('[TP]?[0-9]+',years[0]):raise ValueError('No current salary')
        players[key]=years
    return amounts,hard,players
import concurrent.futures as futures
import hashlib,json,time
from pathlib import Path
from urllib.request import urlopen
from urllib.parse import urlsplit
from io import BytesIO
from PIL import Image
from collections import defaultdict

page=Path('index.html').read_text()
def field(tag):
    return json.JSONDecoder().raw_decode(page.split(tag,1)[1])[0]
book=field(',book=')
clubs=field('const clubs=')
codes=field('const faceCodes=')
names=[r[1] for r in book]+[r[0].split(' — ')[0] for r in field('const rankRows=')]
allowed={'images.sidearmdev.com','cdn-img.zerozero.pt','www.nanterre92.com','cdn.prod.website-files.com','lba-media.s3.eu-south-1.amazonaws.com','www.aba-liga.com','images2.minutemediacdn.com'}
def image(name):
    try:
        c=codes[name]
        if re.fullmatch('[nce][0-9]+',c):
            base='https://cdn.nba.com/headshots/nba/latest/260x190/' if c.startswith('n') else 'https://a.espncdn.com/i/headshots/mens-college-basketball/players/full/'
            url=base+c[1:]+'.png'
        elif urlsplit(c).hostname in allowed and c.startswith('https://'):url=c
        else:raise ValueError('Invalid portrait link')
        with urlopen(url,timeout=10) as res:raw=res.read(6000000)
        pic=Image.open(BytesIO(raw))
        if min(pic.size)<50 or pic.width*pic.height>20000000:raise ValueError('Unusable size')
        pic.load()
        return name,hashlib.sha256(raw).hexdigest()
    except Exception as err:
        return name,'FAIL '+str(err)[:90]

def payroll(t):
    url=clubs[t][2]
    if not re.fullmatch('https://www[.]salaryswish[.]com/teams/[a-z-]+',url):raise ValueError(t)
    try:
        with urlopen(url,timeout=15) as res:source=res.read().decode()
        amounts,hard,rows=read_sheet(source)
    except Exception as err:return t,{'unavailable':str(err)[:90]}
    saved={canonical(p[1]):p[4:] for p in book if p[0]==t}
    return t,{'matching':sum(rows.get(k)==v for k,v in saved.items()),'differences':{k:[saved.get(k),rows.get(k)] for k in sorted(rows.keys()|saved.keys()) if rows.get(k)!=saved.get(k)},'cap':[clubs[t][3][0],amounts[0]]}

with futures.ThreadPoolExecutor(3) as pool:
    sheets=dict(pool.map(payroll,clubs))
    print('SHEETS',sum('matching' in x for x in sheets.values()),'MATCHES',sum(x.get('matching',0) for x in sheets.values()),flush=True)
    for t,row in sheets.items():
        if row.get('differences') or row.get('unavailable'):print(t,str(row)[:300],flush=True)
    checks=defaultdict(list)
    for name,result in pool.map(image,names):checks[result].append(name)
missing={k:v for k,v in checks.items() if k.startswith('FAIL')}
duplicates=[v for k,v in checks.items() if len(v)>1 and not k.startswith('FAIL')]
print('PHOTO CHECK',len(names),'FAILED',sum(map(len,missing.values())),'DUPLICATES',len(duplicates))
print(str(missing)[:1300],str(duplicates)[:500])
Path('audit.json').write_text(json.dumps(dict(sheets=sheets,missing=missing,duplicates=duplicates),indent=2))

