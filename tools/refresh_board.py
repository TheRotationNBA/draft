"""Update the five linked boards only when all 300 ranks can be checked."""
import argparse, json, re, unicodedata
from html.parser import HTMLParser
from pathlib import Path
from urllib.request import urlopen
from urllib.parse import urlsplit
from datetime import datetime
from zoneinfo import ZoneInfo

class Page(HTMLParser):
    def __init__(self, html):
        super().__init__()
        self.rows, self.headings, self.names, self.text = [], [], [], []
        self.skip, self.cell, self.head, self.name, self.row = False, None, None, None, []
        self.feed(html)

    def handle_starttag(self, tag, attrs):
        if tag in ('script','style'): self.skip=True
        if tag=='tr': self.row=[]
        if tag in ('td','th'): self.cell=[]
        if tag in ('h2','h3'): self.head=[]
        if 'mock-row-name' in dict(attrs).get('class','').split(): self.name=[]

    def handle_data(self, data):
        if self.skip: return
        for dest in (self.head,self.cell,self.name,self.text):
            if dest is not None: dest.append(data)

    def handle_endtag(self,tag):
        if tag in ('script','style'): self.skip=False
        if tag in ('td','th') and self.cell is not None:
            self.row.append(' '.join(''.join(self.cell).split()))
            self.cell=None
        if tag=='tr': self.rows.append(self.row)
        if tag in ('h2','h3') and self.head is not None:
            self.headings.append(' '.join(''.join(self.head).split()))
            self.head=None
        if tag=='div' and self.name is not None:
            self.names.append(''.join(self.name).strip())
            self.name=None

def names(page,n):
    if n==0: return list(enumerate(page.names,1))
    if n==1: return [(int(k),p.strip()) for k,p in re.findall(r'#(\d+)\.\s*([^|#]+?)\s*\|',''.join(page.text))]
    if n==2: return [(int(r[0]),r[1]) for r in page.rows if len(r)>=7 and r[0].isdigit()]
    if n==3: return [(int(r[0]),re.split(r'\s+[–-]\s+',r[1])[0]) for r in page.rows if len(r)>1 and r[0].isdigit()]
    return [(int(m[1]),m[2].strip()) for item in page.headings+[r[0] for r in page.rows if r] if (m:=re.match(r'^(\d+)\.\s+([^|]+)',item))]

# Houston's official 2026–27 media guide confirms Joseph ‘JoJo’ Tugler.
# https://uhcougars.com/documents/download/2026/11/4/MBB_2627_Complete_Small.pdf
# Only explicit, verified aliases are allowed: no fuzzy matching or invented prospects.
def norm(s):
    k=re.sub('(iii|ii|jr|sr)$','',re.sub('[^a-z]','',unicodedata.normalize('NFD',s.lower())))
    return {'matthewable':'mattable','milonmomcilovic':'milanmomcilovic','junimobley':'johnmobley','nikkhamenia':'nikolaskhamenia','josephtugler':'jojotugler'}.get(k,k)

def download(url):
    import subprocess
    return subprocess.check_output(['curl','--fail','--silent','--show-error','--location','--proto','=https','--retry','1','--max-time','35',url],timeout=85).decode()

def add_source(board, rows, label, j):
    """Require every rank and exact, verified identity before accepting a source."""
    if [k for k,p in rows]!=list(range(1,61)):
        raise ValueError(f'{label} incomplete or out of order')
    mapped=[(k,norm(p),p) for k,p in rows]
    missing=[p for k,key,p in mapped if key not in board]
    if missing:
        raise ValueError(f'{label} needs verified players and positions for: '+', '.join(missing))
    keys=[key for k,key,p in mapped]
    if len(set(keys))!=60 or any(board[key][1][j]!=61 for key in keys):
        raise ValueError(f'{label} duplicate prospect')
    # Validate all identities before mutating this source's ranking slots.
    for k,key,p in mapped: board[key][1][j]=k

def checked_note(html, when=None):
    """Update the public freshness label only after all five sources verified."""
    when=when or datetime.now(ZoneInfo('America/New_York'))
    stamp=f'{when.strftime("%b")} {when.day}, {when.year}'
    note=(f'Five-board average · 2027 projection · All five top-60 boards checked {stamp} (ET). '
          'Watchlist denotes prospects outside every source top 60. '
          'Inclusion does not confirm eligibility or entry. Select any prospect for the five rankings.')
    updated,count=re.subn(r'<p id="consensusChecked">[^<]*</p>',lambda _:f'<p id="consensusChecked">{note}</p>',html)
    if count != 1: raise ValueError('Missing or duplicate public consensus freshness label')
    return updated

def main():
    parser=argparse.ArgumentParser()
    parser.add_argument('--cache',type=Path)
    parser.add_argument('--apply',action='store_true')
    args=parser.parse_args()
    path=Path('index.html')
    html=path.read_text()
    sources=json.loads(html.split('const boardSources=')[1].splitlines()[0])
    original=html.split('const rankRows=')[1].splitlines()[0]
    previous=json.loads(original)
    board={norm(p.split(' — ')[0]):[p,[61]*5] for p,v in previous}
    hosts=['www.tankathon.com','www.noceilingsnba.com','www.cbssports.com','nbadraftroom.com','sports.yahoo.com']
    if len(sources)!=5 or len(board)!=len(previous): raise ValueError('Check board identity mapping')
    for j,(label,url) in enumerate(sources):
        if urlsplit(url).hostname!=hosts[j] or not url.startswith('https://'): raise ValueError('Unexpected source')
        if args.cache:
            data=(args.cache/(['tank','nc','cbs','room','yahoo'][j]+'.html')).read_text()
        else:
            data=download(url)
        if '2027' not in data: raise ValueError('Unexpected draft year')
        rows=names(Page(data),j)[:60]
        add_source(board,rows,label,j)
        print(label, '60 verified')
    ranked=sorted(board.values(),key=lambda x:(sum(x[1]),x[0].lower()))
    # All five complete boards have now been checked. Keep prior profiles and
    # Nick’s personal board intact; an absent prospect is explicitly a watchlist
    # entry, not a ranked consensus player. Reappearing names reconcile normally.
    for player, ranks in ranked:
        if all(r == 61 for r in ranks): print('Watchlist (outside all five top 60s):', player)
    updated=checked_note(html.replace('const rankRows='+original,'const rankRows='+json.dumps(ranked,ensure_ascii=False,separators=(',',':')),1))
    if previous==ranked: print('Rankings unchanged; all five refreshed.')
    else: print('New verified rankings available')
    if args.apply and updated!=html:
        path.write_text(updated,encoding='utf-8')

if __name__=='__main__': main()
